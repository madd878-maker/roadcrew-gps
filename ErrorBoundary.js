import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }
  componentDidCatch(error) {
    console.warn('RoadCrew ErrorBoundary:', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, backgroundColor: '#0B0D10', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ color: '#00E676', fontSize: 20, fontWeight: '900', marginBottom: 8 }}>⚠️ RoadCrew Recovery</Text>
          <Text style={{ color: '#A9B4C2', fontSize: 13, textAlign: 'center', marginBottom: 20 }}>{this.state.message}</Text>
          <TouchableOpacity onPress={() => this.setState({ hasError: false, message: '' })} style={{ backgroundColor: '#00E676', borderRadius: 12, paddingHorizontal: 22, paddingVertical: 12 }}>
            <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 14 }}>Reiniciar App</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}
