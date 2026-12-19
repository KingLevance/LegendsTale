/* Run after every install (see "postinstall" in package.json): a small change to expo-gl's iPhone view, in node_modules.

   As shipped, expo-gl draws each frame on a graphics thread of its own but leaves the last step, putting the finished
   frame on the screen, to a timer on the app's main thread. Whenever the main thread is held up (and on the phone it is,
   for a second or two at a time, during the arrival and special-move cutaways), finished frames pile up unseen: the game
   runs on at sixty a second behind a frozen picture, and all that's seen is how it ended.

   With this change the graphics thread puts each frame on the screen itself, the moment it has finished drawing it, and
   the main thread's timer no longer does. Nothing else about the view changes.

   The change only reaches the app through a new build (an .ipa): it is native code, which an over-the-air update can't
   carry. It is written to fail loudly rather than quietly do nothing if a later expo-gl no longer matches. */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'node_modules', 'expo-gl', 'ios', 'GLView.swift');
const MARK = '// LegendsTale: shown from the graphics thread';

if (!fs.existsSync(file)) {
  console.log('[patch-expo-gl] expo-gl is not installed here; nothing to do');
  process.exit(0);
}
let src = fs.readFileSync(file, 'utf8');
if (src.includes(MARK)) {
  console.log('[patch-expo-gl] already applied');
  process.exit(0);
}

const swaps = [
  // 1. The main thread's timer no longer presents.
  ['      if viewColorbuffer != 0 && !isRenderbufferPresented {\n', '      if false && viewColorbuffer != 0 && !isRenderbufferPresented {\n'],
  // 2. The graphics thread presents each frame as soon as it has drawn it. (The same two calls the timer used to queue
  //    onto this very thread, in the same graphics context; glFlush first, as every block on this thread ends with.)
  [
    '      EXGLContextDrawEnded(glContext.contextId)\n\n      blitFramebuffers()\n',
    '      EXGLContextDrawEnded(glContext.contextId)\n\n      blitFramebuffers()\n' +
      '      ' + MARK + ', as soon as the frame is drawn.\n' +
      '      if glContext.isInitialized() && viewFramebuffer != 0 && viewColorbuffer != 0 {\n' +
      '        glFlush()\n' +
      '        glBindRenderbuffer(GLenum(GL_RENDERBUFFER), self.viewColorbuffer)\n' +
      '        self.eaglContext.presentRenderbuffer(Int(GL_RENDERBUFFER))\n' +
      '        isRenderbufferPresented = true\n' +
      '      }\n',
  ],
];
for (const [from, to] of swaps) {
  if (src.split(from).length !== 2) {
    console.error('[patch-expo-gl] expo-gl has changed and this patch no longer fits: ' + JSON.stringify(from.trim().split('\n')[0]));
    console.error('[patch-expo-gl] update scripts/patch-expo-gl.cjs for this version of expo-gl (or remove it from "postinstall").');
    process.exit(1);
  }
  src = src.replace(from, to);
}
fs.writeFileSync(file, src);
console.log('[patch-expo-gl] applied: frames are shown from the graphics thread');
