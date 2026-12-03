import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { HybridAutoPlay, MapTemplate } from '@iternio/react-native-auto-play';

export default function AndroidAutoRoot() {
  useEffect(() => {
    try {
      const mapTpl = new MapTemplate({
        component: () => (
          <View style={{ flex: 1, backgroundColor: '#0B0D10', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#00E676', fontSize: 22, fontWeight: '900' }}>ROADCREW GPS</Text>
          </View>
        ),
        onStopNavigation: () => {},
      });
      if (typeof mapTpl.setRootTemplate === 'function') {
        mapTpl.setRootTemplate();
      } else if (typeof HybridAutoPlay?.setRootTemplate === 'function') {
        HybridAutoPlay.setRootTemplate(mapTpl.id);
      }
    } catch (e) {
      console.warn('Android Auto MapTemplate init:', e);
    }
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#0B0D10', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#00E676', fontSize: 22, fontWeight: '900' }}>ROADCREW GPS</Text>
    </View>
  );
}
