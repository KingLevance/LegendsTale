// A game controller connected to the phone (a PS5 or PS4 pad, an Xbox one, or any other with two sticks), as it is at the
// moment it's asked for. The game asks once a frame (src/pad/pad.ts).
import ExpoModulesCore
import GameController
import UIKit

public class GamepadModule: Module {
  private var watching: [NSObjectProtocol] = []
  private var claimed: ObjectIdentifier?
  private let lock = NSLock()
  private var pressed = 0

  public func definition() -> ModuleDefinition {
    Name("LegendsGamepad")

    // Nil with nothing connected; or the sticks (x to the right, y up), the triggers (0 to 1), the buttons as bits in the
    // order of the web's "standard" gamepad, and whose pad it is (1: PlayStation, 2: any other).
    Function("read") { () -> [Double]? in
      guard let controller = GamepadModule.current(), let pad = controller.extendedGamepad else {
        return nil
      }
      self.claim(controller, pad)
      // (With whatever's been pressed and let go of again since it was last asked.)
      let bits = GamepadModule.buttons(pad) | self.taken()
      var kind = 2.0
      if pad is GCDualSenseGamepad || pad is GCDualShockGamepad {
        kind = 1.0
      }
      return [
        Double(pad.leftThumbstick.xAxis.value), Double(pad.leftThumbstick.yAxis.value),
        Double(pad.rightThumbstick.xAxis.value), Double(pad.rightThumbstick.yAxis.value),
        Double(pad.leftTrigger.value), Double(pad.rightTrigger.value),
        Double(bits), kind
      ]
    }

    OnCreate {
      // With a controller in your hands nobody touches the screen: it mustn't dim and lock for that.
      let center = NotificationCenter.default
      for name in [Notification.Name.GCControllerDidConnect, Notification.Name.GCControllerDidDisconnect] {
        self.watching.append(center.addObserver(forName: name, object: nil, queue: nil) { _ in
          GamepadModule.stayAwake()
        })
      }
      GamepadModule.stayAwake()
    }

    OnDestroy {
      self.watching.forEach { NotificationCenter.default.removeObserver($0) }
      self.watching = []
    }
  }

  // Which buttons are down, a bit for each.
  private static func buttons(_ pad: GCExtendedGamepad) -> Int {
    var bits = 0
    func put(_ bit: Int, _ button: GCControllerButtonInput?) {
      if let button = button, button.isPressed { bits |= 1 << bit }
    }
    put(0, pad.buttonA)
    put(1, pad.buttonB)
    put(2, pad.buttonX)
    put(3, pad.buttonY)
    put(4, pad.leftShoulder)
    put(5, pad.rightShoulder)
    put(8, pad.buttonOptions)
    put(9, pad.buttonMenu)
    put(10, pad.leftThumbstickButton)
    put(11, pad.rightThumbstickButton)
    put(12, pad.dpad.up)
    put(13, pad.dpad.down)
    put(14, pad.dpad.left)
    put(15, pad.dpad.right)
    if let sense = pad as? GCDualSenseGamepad {
      put(17, sense.touchpadButton)
    } else if let shock = pad as? GCDualShockGamepad {
      put(17, shock.touchpadButton)
    }
    return bits
  }

  // What's been pressed since this was last asked.
  private func taken() -> Int {
    lock.lock()
    defer { lock.unlock() }
    let was = pressed
    pressed = 0
    return was
  }

  private static func stayAwake() {
    DispatchQueue.main.async {
      UIApplication.shared.isIdleTimerDisabled = GamepadModule.current() != nil
    }
  }

  private static func current() -> GCController? {
    if let now = GCController.current, now.extendedGamepad != nil {
      return now
    }
    return GCController.controllers().first { $0.extendedGamepad != nil }
  }

  // The two small buttons in the middle are the game's: iOS would otherwise wait on them for its own (a screenshot).
  private func claim(_ controller: GCController, _ pad: GCExtendedGamepad) {
    if claimed == ObjectIdentifier(controller) { return }
    claimed = ObjectIdentifier(controller)
    pad.buttonOptions?.preferredSystemGestureState = .disabled
    pad.buttonMenu.preferredSystemGestureState = .disabled
    // A quick tap can come and go between two frames of the game: it's kept till the game has seen it.
    pad.valueChangedHandler = { [weak self] pad, _ in
      let now = GamepadModule.buttons(pad)
      guard let self = self, now != 0 else { return }
      self.lock.lock()
      self.pressed |= now
      self.lock.unlock()
    }
  }
}
