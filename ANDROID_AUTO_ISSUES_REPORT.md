# Informe de Problemes Android Auto - RoadCrew GPS Motero

Fecha: 2024-12-05

## Problemes Detectats

### 1. 🔴 CRÍTICO: `MapTemplate.setRootTemplate()` no existeix

**Ubicació:** `carService.js:88`

**Problema:**
```javascript
mapTemplate = new MapTemplate({
  component: AndroidAutoRoot,
  onStopNavigation: () => {},
});
mapTemplate.setRootTemplate?.();  // ❌ Mètode que no existeix
```

L'API correcta és `HybridAutoPlay.setRootTemplate(mapTemplate)`, no `mapTemplate.setRootTemplate()`.

**Impacte:** Android Auto no es coneix. La pantalla queda buida.

---

### 2. 🔴 CRÍTICO: `updateRoutes()` no és el mètode correcte

**Ubicació:** `carService.js:97, 108`

**Problema:**
```javascript
mapTemplate.updateRoutes?.([{ coordinates }]);  // ❌ Mètode que no existeix

// Correcte:
HybridAutoPlay.setRootTemplate(mapTemplate);  // Establir
mapTemplate.updateRoutes?.([{ coordinates }]);  // Actualitzar (si existeix)
```

L'API de `MapTemplate` no té `updateRoutes()`. Els mètodes correctes són:
- `mapTemplate.setRootTemplate()`
- Actualitzar mitjançant props del component

---

### 3. 🟠 ALTO: AndroidAutoRoot component no rep les dades

**Ubicació:** `AndroidAutoRoot.js:5-25`

**Problema:**
```javascript
export default function AndroidAutoRoot() {
  useEffect(() => {
    // ❌ Sense props, sense dades de ruta
    // ❌ Component estàtic, no reactiu
    // ❌ onStopNavigation no es crida
  }, []);
  
  return (
    <View style={{ flex: 1, ... }}>
      <Text>ROADCREW GPS</Text>  // ❌ Sense mapa, sense ruta
    </View>
  );
}
```

El component:
- No rep props de ruta
- No rep props de localització
- No és reactiu a canvis

---

### 4. 🟠 ALTO: Callback `onStopNavigation` mai no es crida

**Ubicació:** `carService.js:72, AndroidAutoRoot.js:14`

**Problema:**
```javascript
mapTemplate = new MapTemplate({
  component: AndroidAutoRoot,
  onStopNavigation: () => {},  // ❌ Callback buit, mai no es crida
});
```

No hi ha forma que l'usuari pugui cancel·lar la navegació desde Android Auto.

---

### 5. 🟠 ALTO: Falta desconnexió en listener de didConnect

**Ubicació:** `carService.js:91-92`

**Problema:**
```javascript
const sub = HybridAutoPlay.addListener?.('didConnect', setupAuto);
// ❌ No hi ha listener per a 'didDisconnect'
// ❌ mapTemplate no es neteja quan es desconnecta
```

Quan es desconnecta Android Auto, mapTemplate queda en memoria.

---

### 6. 🟡 MEDIO: AndroidAutoRoot.js duplica codi

**Ubicació:** `AndroidAutoRoot.js`

**Problema:**
```javascript
useEffect(() => {
  try {
    const mapTpl = new MapTemplate({...});
    mapTpl.setRootTemplate?.();  // ❌ Duplicat del codi a carService.js
    HybridAutoPlay.setRootTemplate(mapTpl.id);
  } catch (e) { ... }
}, []);

return (
  <View>
    <Text>ROADCREW GPS</Text>  // ❌ Mateix que el retorn de carService
  </View>
);
```

Hi ha codi duplicat entre `carService.js` i `AndroidAutoRoot.js`.

---

### 7. 🟡 MEDIO: Manca integració amb localització en temps real

**Ubicació:** Sense codi equivalent

**Problema:**
Falta:
- Passar localització en temps real a Android Auto
- Passar ruta en temps real a Android Auto
- Actualitzar icones de botó (fuel, emergency, hazard)
- Passar informació de la ruta (durada, distancia, etc.)

---

### 8. 🟡 MEDIO: No hi ha gestió d'errors en carService.js

**Ubicació:** `carService.js:91-109`

**Problema:**
```javascript
const sub = HybridAutoPlay.addListener?.('didConnect', setupAuto);
// ❌ Cap logging si el listener no s'afegeix
// ❌ Cap verificació que HybridAutoPlay estigui disponible
```

---

## Solucions Proposades

### Fix 1: Corregir `setRootTemplate()`

```javascript
const setupAuto = () => {
  try {
    mapTemplate = new MapTemplate({
      component: AndroidAutoRoot,
      onStopNavigation: () => {
        console.info('Navigation stopped from Android Auto');
        // Cridar callback de l'app
      },
    });
    // ❌ INCORRECTE: mapTemplate.setRootTemplate?.();
    // ✅ CORRECTE:
    if (typeof HybridAutoPlay?.setRootTemplate === 'function') {
      HybridAutoPlay.setRootTemplate(mapTemplate);
    }
  } catch (error) {
    console.error('Android Auto: failed to setup map template:', error);
  }
};
```

### Fix 2: Afegir listener didDisconnect

```javascript
const sub1 = HybridAutoPlay.addListener?.('didConnect', setupAuto);
const sub2 = HybridAutoPlay.addListener?.('didDisconnect', () => {
  mapTemplate = null;
  console.info('Android Auto disconnected');
});

return () => {
  sub1?.remove?.();
  sub2?.remove?.();
  mapTemplate = null;
};
```

### Fix 3: Passar props a AndroidAutoRoot

```javascript
// En carService.js:
mapTemplate = new MapTemplate({
  component: (props) => <AndroidAutoRoot {...props} onStop={() => console.info('Stop')} />,
  onStopNavigation: () => console.info('Navigation stopped'),
});

// En AndroidAutoRoot.js:
export default function AndroidAutoRoot({ onStop }) {
  return (
    <View style={{ flex: 1, ... }}>
      <Text>ROADCREW GPS</Text>
      <TouchableOpacity onPress={onStop}>
        <Text>Parar</Text>
      </TouchableOpacity>
    </View>
  );
}
```

### Fix 4: Eliminar codi duplicat

Eliminar el `useEffect` de AndroidAutoRoot.js i deixar només la renderització del component.

---

## Checklist de Implementació

- [ ] Corregir `setRootTemplate()` en carService.js
- [ ] Afegir listener `didDisconnect`
- [ ] Passar props a AndroidAutoRoot
- [ ] Eliminar codi duplicat
- [ ] Passar localització en temps real
- [ ] Passar ruta en temps real
- [ ] Logging adequat
- [ ] Testing en device amb Android Auto

---

## Dependències Requeridas

```json
"@iternio/react-native-auto-play": "latest",
"@bradford-tech/expo-carplay": "latest"
```

Verificar que están correctament instal·lades:
```bash
npm list @iternio/react-native-auto-play
npm list @bradford-tech/expo-carplay
```

