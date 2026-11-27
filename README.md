# Cortadoras Saga y Signcut — Illustrator panels

Dos paneles gratuitos y de código abierto para **imprimir y cortar con plotter** desde Illustrator: marcas de registro, códigos QR, contornos de corte y exportación a PLT/PDF.

| Carpeta | Nombre en Illustrator | Estilo |
|---|---|---|
| `com.saga.standard` | **Saga Pepperina** | barra de íconos |
| `com.pepperina.signcut` | **Signcut Pepperina** | 3 pestañas: Marcas, Contorno, Exportar |

Podés instalar uno o los dos. Funcionan en Illustrator 2020 (v24) o más nuevo. Son paneles CEP (HTML + ExtendScript), sin compilar.

![Resultado: marcas de registro, flecha, marco guía y contornos de corte](docs/img/resultado.jpg)

*Contornos de corte que siguen la forma de vectores (estrella, sticker con texto) y de una imagen con fondo de color (el fondo queda afuera). Marcas de registro en las 4 esquinas, flecha de entrada y marco guía.*

## Instalación

### Windows

1. Descargá este repositorio (botón **Code → Download ZIP**) y descomprimilo.
2. Copiá `com.saga.standard` y/o `com.pepperina.signcut` a:
   ```
   C:\Users\<tu usuario>\AppData\Roaming\Adobe\CEP\extensions\
   ```
   `AppData` está oculta: pegá la ruta en la barra del Explorador. Si `extensions` no existe, creala.
3. Permití paneles sin firma de Adobe (una sola vez). En PowerShell:
   ```powershell
   foreach ($v in 11,12,13) { New-Item -Path "HKCU:\Software\Adobe\CSXS.$v" -Force | Out-Null; Set-ItemProperty -Path "HKCU:\Software\Adobe\CSXS.$v" -Name PlayerDebugMode -Value "1" }
   ```
4. Abrí Illustrator: **Ventana → Extensiones → Saga Pepperina / Signcut Pepperina**.

### Mac

1. Descargá y descomprimí el repositorio.
2. Copiá las carpetas a:
   ```
   ~/Library/Application Support/Adobe/CEP/extensions/
   ```
   En Finder: **Ir → Ir a la carpeta…** y pegá la ruta. Si `CEP` o `extensions` no existen, crealas.
3. Permití paneles sin firma de Adobe (una sola vez). En Terminal:
   ```bash
   for v in 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done; killall cfprefsd
   ```
4. Abrí Illustrator: **Ventana → Extensiones**.

> Probado en Windows con Illustrator 2026. En Mac todavía no está probado; "Enviar a SignCut" es solo para Windows.

## Saga Pepperina

<img src="docs/img/saga-pepperina.jpg" alt="Panel Saga Pepperina con la configuración abierta" width="290">

Barra de íconos:

1. Marcas de registro (4 puntos en las esquinas).
2. Código QR con número de trabajo.
3. Mover la selección a la capa **Cut** (corte).
4. Mover la selección a la capa **Crease** (doblez).
5. **Marco de corte** que sigue la forma:
   - imagen PNG transparente, con fondo blanco o con fondo de color: calca la silueta y deja el fondo afuera;
   - vectores, grupos y textos: sigue su forma;
   - distancia y grosor configurables.
6. Exportar **PLT** (HPGL, pluma 1 corte / pluma 2 doblez, offset de cuchilla). El nombre sale del número del QR.
7. Exportar PDF.

La configuración (llave) se guarda entre sesiones. Capas: `Cut`, `Crease`, `_Reg_Marks`, `Print Data`.

## Signcut Pepperina

| Marcas | Contorno | Exportar |
|---|---|---|
| <img src="docs/img/signcut-marcas.jpg" alt="Pestaña Marcas" width="300"> | <img src="docs/img/signcut-contorno.jpg" alt="Pestaña Contorno" width="300"> | <img src="docs/img/signcut-exportar.jpg" alt="Pestaña Exportar" width="300"> |

| Sin QR: flecha de entrada | Con QR: abajo a la derecha |
|---|---|
| <img src="docs/img/detalle-flecha.jpg" alt="Flecha junto a la marca de abajo a la derecha y marco guía" width="330"> | <img src="docs/img/detalle-qr.jpg" alt="QR con su número junto a la marca de abajo a la derecha" width="330"> |

**Marcas**
- Tipo de máquina (Vulcan FC-500VC o personalizado), tamaño de marca, segmentos y márgenes.
- Máscara blanca alrededor de las marcas.
- **Sin QR:** una flecha `^` al lado de la marca de abajo a la derecha indica por dónde entra la hoja.
- **Con QR:** el QR va abajo a la derecha, donde la máquina empieza a leer. Opcional: segundo QR arriba a la izquierda y número impreso.
- Marco guía (no se imprime) que rodea marcas, flecha y QR.

**Contorno**
- Distancia, grosor de línea, esquinas vivas, rasterizar vectores, mantener objetos internos.
- *Borrar* quita solo los contornos que hizo el panel.

**Exportar**
- PLT para corte.
- PDF para imprimir (con marcas y QR, sin líneas de corte).
- Enviar a SignCut Pro 2 (experimental, Windows).

Capas, de arriba a abajo: `scpro2_contours` · tu diseño · `scpro2_printmargin` (no se imprime) · `scpro2_printonly` · `scpro2_regmarks`.

## Notas

- Exportar PDF guarda el documento como PDF: después volvé a guardar tu `.ai`.
- Signcut Pepperina recarga su código de Illustrator (`jsx/host.jsx`) en cada botón; los cambios en la interfaz del panel necesitan reiniciar Illustrator.
- La configuración se guarda en `SagaPepperina.json` y `SignCutPepperina.json`, en la carpeta de datos del usuario.

## Créditos y aviso

- `js/qrcode.js`: *QR Code Generator for JavaScript*, © 2009 Kazuhiko Arase, licencia MIT. "QR Code" es marca registrada de DENSO WAVE INCORPORATED.
- Proyecto independiente, **sin relación** con Saga, SignCut / Whisqu Graphic AB, Vulcan, Roland ni Adobe. Los nombres de productos y máquinas se usan solo para describir compatibilidad y son marcas de sus dueños.

## Licencia

[MIT](LICENSE)
