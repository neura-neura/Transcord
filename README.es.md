<p align="center">
  <img src="build/icon.svg" alt="Logotipo de Transcord" width="128">
</p>

<h1 align="center">Transcord</h1>

<p align="center">Dictado por voz y traducción local opcional para Discord en Windows y macOS.</p>

[English](README.md) · **Español** · [简体中文](README.zh-CN.md)

Con Transcord puedes dejar abierto un chat de Discord, cambiar a otra aplicación y responder con la voz. Reúne [Vesktop](https://github.com/Vencord/Vesktop), [Vencord](https://github.com/Vendicated/Vencord), [Hex](https://github.com/anomalyco/hex) para reconocer tu voz y [Ollama](https://github.com/ollama/ollama) para traducir en tu equipo si lo deseas.

## 1. Instala Transcord e inicia sesión

Abre la [última versión](https://github.com/neura-neura/Transcord/releases/latest) y busca tu descarga en **Assets** (archivos del release).

| Plataforma | Descarga | Qué hacer |
| --- | --- | --- |
| Windows x64 | `Transcord-Setup-…-x64.exe` | Ejecuta el instalador sin firma y abre Transcord. |
| Mac con Apple Silicon y macOS 15 o posterior | `Transcord-macOS-arm64.dmg` | Abre el DMG, arrastra Transcord a **Aplicaciones** y ábrelo desde ahí. Esta compilación usa firma ad hoc. Consulta las [instrucciones del primer arranque en macOS](TRANSCORD.md#macos). |

En la pantalla inicial, deja **Discord Branch** en **stable**. Si empiezas de cero, deja **Import Settings** sin marcar. El inicio automático, la actividad de juego y minimizar a la bandeja son opcionales. Haz clic en **Continue** e inicia sesión en Discord. Tras cargar el idioma de Discord, Transcord mostrará sus controles en español, inglés o chino. Para los demás idiomas usará el inglés.

<img src="docs/screenshots/setup-first-launch.png" alt="Pantalla de primer arranque con stable seleccionado y el botón Continue en la esquina inferior derecha" width="520">

## 2. Configura el micrófono y prueba el dictado

1. Haz clic en el engranaje junto a tu nombre en Discord, abre **Voz y vídeo** y elige el micrófono en **Dispositivo de entrada**. Si el sistema solicita acceso al micrófono, concédelo.
2. En **Ajustes de usuario → Dictado y traducción**, elige el idioma que vas a hablar y deja el **Modelo de dictado** en **Automático** para empezar. Si prefieres descargar un modelo primero, abre **Biblioteca de modelos → Hex** y elige uno compatible con tu idioma. El chino mandarín está disponible.
3. Ajusta la **Pausa antes de enviar** y haz clic en **Guardar cambios** al final del panel. Deja la traducción apagada en la primera prueba para comprobar el micrófono y la transcripción.
4. Abre un chat donde puedas escribir. Elige una conversación de prueba, ya que Transcord enviará la frase al cumplirse la pausa configurada. Pulsa **Ctrl + Mayús + F9** en Windows o **Comando + Mayús + 9** en macOS, di una frase corta y espera. Pulsa el mismo atajo otra vez para detener el dictado.

![Ajustes de dictado con el idioma hablado, el modelo de Hex y los controles de traducción](docs/screenshots/dictation-settings.png)

Si quieres seguir la transcripción mientras usas otra aplicación, habilita la **Ventana flotante** en Dictado y traducción y guarda los cambios. La ventana puede mostrar el destinatario, la transcripción en directo y la vista previa de la traducción.

<img src="docs/screenshots/floating-translating.png" alt="Ventana flotante de dictado con una traducción y el chat fijado" width="350">

## 3. Activa la traducción local si la necesitas

1. En **Dictado y traducción**, selecciona **Preparar traducción local** si aparece. Windows ya incluye el motor de Ollama. En macOS, Transcord detecta Ollama o lo instala si hace falta.
2. En **Biblioteca de modelos → Ollama**, usa un modelo detectado o descarga uno. Puedes empezar con `kaelri/hy-mt2:1.8b-q8_0`. Abre los controles de **Probar** del modelo para traducir un texto de prueba sin enviar un mensaje a Discord.
3. Vuelve a **Dictado y traducción**, elige el idioma de destino y el modelo de Ollama y pulsa **Guardar cambios**. Estos ajustes se aplican a los mensajes que dictas. Para traducir los mensajes que recibes, usa el plugin Translate del paso 5.

![Biblioteca de Ollama con la selección de modelos y una prueba de traducción local](docs/screenshots/ollama-library.png)

## 4. Importa el repositorio de plugins

1. Abre **Ajustes de usuario → Vencord Settings → Plugins**.
2. En **Repositorio de plugins**, pega esta dirección.

   ```text
   https://github.com/neura-neura/transcord-plugins
   ```

3. Haz clic en **Importar desde GitHub**. Revisa la dirección en el cuadro de confirmación y pulsa **Importar**. Transcord se reiniciará para cargar la versión confirmada.

![Pestaña Plugins con la dirección del repositorio de Transcord y el botón Importar desde GitHub](docs/screenshots/setup-import-plugins-es.png)

Las capturas de plugins muestran datos de ejemplo. Algunas capturas muestran la interfaz en inglés.

## 5. Activa y configura los plugins

Después del reinicio, vuelve a **Plugins**. Busca **TaskbarPresence** o **Translate** y activa el interruptor de cada plugin que quieras usar. El engranaje abre sus opciones. Si Vencord te pide recargar la aplicación, acepta.

![TaskbarPresence y el fork de Translate con los engranajes de configuración y los interruptores activados](docs/screenshots/setup-enable-plugins-es.png)

- **TaskbarPresence** tiene interruptores independientes para el indicador de voz y los avisos de mensajes. En Windows, el estado de voz aparece en la barra de tareas y los avisos hacen parpadear el icono de la bandeja junto al reloj. A veces el icono está dentro del menú de iconos ocultos. En macOS, el estado de voz aparece en el Dock y la barra de menús, y los avisos pueden hacer parpadear el icono de la barra de menús y rebotar el del Dock.
- **Translate** conserva el nombre del plugin incluido en Vencord. Tras la importación, busca **Versión de Translate para Transcord por @neura-neura** en la descripción. Abre Translate junto al cuadro de mensaje, elige **Ollama (local)** y selecciona un modelo. Si quieres ver traducciones debajo de los mensajes nuevos del chat abierto, activa **Traducir automáticamente los mensajes recibidos**. La opción empieza desactivada. El proveedor que elijas procesa el texto de los mensajes que se traducen.

Para actualizar los plugins importados, pulsa **Buscar cambios** y confirma. **Restaurar plugins integrados** vuelve a la lista que trae Transcord.

## Compilación y más información

- [Cómo compilar para Windows y macOS, rutas de almacenamiento y ajustes avanzados (en inglés)](TRANSCORD.md)
- [Repositorio de plugins de Transcord e instrucciones de compilación (en inglés)](https://github.com/neura-neura/transcord-plugins)
- [Política de Discord sobre la automatización de cuentas de usuario](https://support.discord.com/hc/en-us/articles/115002192352-Automated-User-Accounts-Self-Bots). Transcord envía los mensajes dictados desde el cliente de Discord con tu sesión iniciada.

Transcord conserva la [licencia GPL-3.0-or-later](LICENSE) de Vesktop. Las licencias y avisos de los motores incluidos están en [vendor](vendor).
