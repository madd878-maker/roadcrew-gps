const { withAndroidManifest, withDangerousMod, withGradleProperties } = require('@expo/config-plugins');
const path = require('path');
const fs = require('fs');

module.exports = function withAudioFocus(config) {
  // Add required permissions for audio focus
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;

    if (!manifest['uses-permission']) {
      manifest['uses-permission'] = [];
    }

    const audioPerms = [
      'android.permission.MODIFY_AUDIO_SETTINGS',
      'android.permission.ACCESS_NOTIFICATION_POLICY',
    ];

    for (const perm of audioPerms) {
      if (!manifest['uses-permission'].some((p) => p.$?.['android:name'] === perm)) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }

    return cfg;
  });

  // Add native Java code for audio focus management
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const javaDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        'com',
        'roadcrew',
        'app'
      );

      fs.mkdirSync(javaDir, { recursive: true });

      const audioFocusCode = `package com.roadcrew.app;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;

public class AudioFocusManager {
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private Context context;

    public AudioFocusManager(Context context) {
        this.context = context;
        this.audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
    }

    public void requestAudioFocus() {
        if (audioManager == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AudioAttributes audioAttributes = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build();

            audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(audioAttributes)
                .setOnAudioFocusChangeListener(focusChangeListener)
                .build();

            audioManager.requestAudioFocus(audioFocusRequest);
        } else {
            audioManager.requestAudioFocus(
                focusChangeListener,
                AudioManager.STREAM_MUSIC,
                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
            );
        }
    }

    public void abandonAudioFocus() {
        if (audioManager == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && audioFocusRequest != null) {
            audioManager.abandonAudioFocusRequest(audioFocusRequest);
        } else {
            audioManager.abandonAudioFocus(focusChangeListener);
        }
    }

    private AudioManager.OnAudioFocusChangeListener focusChangeListener =
        new AudioManager.OnAudioFocusChangeListener() {
            @Override
            public void onAudioFocusChange(int focusChange) {
                // Handle focus changes if needed
                // For navigation guidance, we maintain focus even when other apps are playing
            }
        };
}
`;

      fs.writeFileSync(path.join(javaDir, 'AudioFocusManager.java'), audioFocusCode, 'utf8');

      return cfg;
    },
  ]);

  return config;
};
