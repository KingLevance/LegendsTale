Pod::Spec.new do |s|
  s.name           = 'Gamepad'
  s.version        = '1.0.0'
  s.summary        = 'Reads a connected game controller.'
  s.description    = 'Reads a connected game controller (PS5, PS4, Xbox, MFi) through Apple\'s GameController framework.'
  s.license        = 'MIT'
  s.author         = 'LegendsTale'
  s.homepage       = 'https://github.com/KingLevance/LegendsTale'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'GameController'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
