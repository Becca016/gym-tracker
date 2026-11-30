# 💪 Gym Tracker

Aplicación móvil para gestionar entrenamientos de gimnasio, organizar rutinas, registrar ejercicios y realizar un seguimiento del progreso.

Proyecto personal desarrollado con **React Native, Expo y TypeScript**, utilizando SQLite para el almacenamiento local de datos.

## 📱 Funcionalidades

- **Gestión de rutinas:** creación, consulta y administración de rutinas de entrenamiento.
- **Gestión de ejercicios:** incorporación y organización de ejercicios dentro de cada rutina.
- **Registro de entrenamientos:** seguimiento de ejercicios, series, repeticiones y pesos utilizados.
- **Temporizador de descanso:** control del tiempo de recuperación entre series.
- **Descanso automático:** configuración del tiempo de descanso.
- **Seguimiento del progreso:** consulta de la información registrada durante los entrenamientos.
- **Almacenamiento local:** persistencia de datos mediante SQLite.
- **Modo sin conexión:** acceso a los datos almacenados sin necesidad de Internet.

## 🛠️ Tecnologías utilizadas

| Tecnología | Aplicación |
|---|---|
| React Native | Desarrollo de la interfaz móvil |
| Expo SDK 58 | Entorno de desarrollo |
| TypeScript | Tipado estático |
| Expo Router | Navegación entre pantallas |
| Expo SQLite | Almacenamiento local |
| React | Construcción de interfaces |

## 📂 Estructura del proyecto

```text
gym-tracker/
├── src/
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── index.tsx
│   │   │   ├── progreso.tsx
│   │   │   └── rutinas/
│   │   ├── descanso.tsx
│   │   └── entrenando.tsx
│   ├── components/
│   ├── constants/
│   ├── db/
│   └── hooks/
├── assets/
├── app.json
├── package.json
└── README.md
```

## ⚙️ Instalación y ejecución

### Requisitos previos

- Node.js
- npm
- Expo CLI mediante `npx`

### 1. Clonar el repositorio

```bash
git clone https://github.com/Becca016/gym-tracker.git
```

### 2. Ingresar al directorio

```bash
cd gym-tracker
```

### 3. Instalar dependencias

```bash
npm install
```

### 4. Iniciar el proyecto

```bash
npx expo start
```

También se puede iniciar específicamente para las siguientes plataformas:

```bash
npx expo start --android
npx expo start --ios
npx expo start --web
```

## 🗄️ Almacenamiento de datos

La aplicación utiliza **SQLite** mediante Expo SQLite para almacenar información local relacionada con:

- Rutinas de entrenamiento.
- Ejercicios.
- Sesiones de entrenamiento.
- Registros de entrenamiento.
- Configuraciones de descanso.

Los datos se almacenan localmente en el dispositivo.

## 🧪 Validaciones del proyecto

Durante el desarrollo se realizaron verificaciones mediante:

```bash
npx tsc --noEmit
npx expo-doctor
```

## 🚧 Estado del proyecto

Proyecto personal en desarrollo. Se encuentra en evolución continua, incorporando mejoras funcionales y de interfaz.

## 👩‍💻 Autora

**Rebeca Lezcano**

- GitHub: [@Becca016](https://github.com/Becca016)
- Proyecto: [Gym Tracker](https://github.com/Becca016/gym-tracker)

## 📄 Licencia

Proyecto personal publicado con fines educativos y de portfolio profesional.