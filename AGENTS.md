# AGENTS.md

## PRODUCTO
App de gimnasio para Android: asistencia, horas, rutinas y progreso, offline, datos guardados en el teléfono.

Reglas: todo con un solo toque, sin escribir nada durante el entrenamiento. Cada serie aparece con peso y repeticiones precargados (los de la última vez) y un botón grande "Hecho" la registra. Al tocar "Hecho" empieza un descanso de 2:00 (con interruptor para desactivarlo). El descanso es solo para descansar: sin campos. Lo único permitido es un toque opcional para subir el peso de la próxima serie (+2,5 kg o +5 kg). Corregir un dato es la excepción: un enlace pequeño "Hice algo distinto · cambiar".

## TECNOLOGÍA
Expo SDK 58, React Native, TypeScript, Expo Router, expo-sqlite para la base de datos local, estado simple con React (hooks y context). Los paquetes se instalan siempre con "npx expo install" para que coincidan con el SDK.

## ENTORNO Y LÍMITES
 Sin Android Studio ni emulador: se prueba en el celular con Expo Go. El servidor "npx expo start" ya corre en otra terminal: no lo inicies ni lo reinicies. No ejecutes comandos largos como npm install o npx expo install.
