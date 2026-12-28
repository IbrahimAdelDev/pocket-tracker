Pod::Spec.new do |s|
  s.name           = 'PocketNative'
  s.version        = '1.0.0'
  s.summary        = 'Automatic backup file for Pocket Tracker'
  s.description    = 'Writes the backup to a file the user picked once'
  s.author         = 'Ibrahim Adel Elkerdawy'
  s.homepage       = 'https://github.com/IbrahimAdelDev/pocket-tracker'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,swift}'
end
