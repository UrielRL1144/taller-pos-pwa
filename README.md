## 📱 AutoRepair POS PWA

**Aplicación Web Progresiva** desarrollada como proyecto independiente para apoyar la administración básica de servicios en un taller mecánico.

> El objetivo principal del proyecto fue crear una herramienta sencilla, rápida y altamente adaptable a dispositivos móviles para registrar servicios, calcular costos, estimar la utilidad y consultar la información operativa clave del negocio desde una interfaz limpia y clara.

---

### 🔍 Problema que busca resolver

En el entorno de los talleres mecánicos, el registro de servicios, costos de refacciones, mano de obra y ganancias suele llevarse de forma manual o poco organizada. Esto dificulta conocer con precisión métricas esenciales como: *¿cuánto se cobró?*, *¿cuánto se gastó?* y *¿qué utilidad neta dejó cada trabajo?*

Esta aplicación propone una **solución práctica y centralizada** para digitalizar el registro de servicios y automatizar los cálculos básicos, ayudando a tener un control mucho más claro y eficiente de la operación diaria.

---

### ⚡ Funcionalidades principales

* 🛠️ **Gestión operativa:** Registro estructurado de los servicios técnicos realizados en el taller.
* 💵 **Control de egresos:** Captura de costos reales asociados a refacciones y mano de obra de terceros.
* 📊 **Módulo financiero básico:** Cálculo automatizado y aproximado de la utilidad neta por cada servicio.
* 🎨 **Interfaz intuitiva:** Consulta ágil de registros desde una plataforma moderna y completamente responsiva.
* 📲 **Experiencia nativa (PWA):** Instalación directa en dispositivos móviles compatibles para su uso sin depender del navegador.
* ☁️ **Persistencia en la nube:** Integración con *Firebase* para el almacenamiento seguro y en tiempo real de los datos.

---

### 🛠️ Tecnologías utilizadas

* 🖥️ **Frontend:** `React` • `TypeScript` • `Vite` • `Tailwind CSS`
* 🗄️ **Base de datos y Servicios:** `Firebase Firestore` *(Configurado de forma segura mediante variables de entorno)*
* 🚀 **Despliegue:** `Vercel`
* 📦 **Otros:** `Progressive Web App (PWA)` • `Diseño Responsivo` • `Manejo de estado en frontend`

---

### 🧠 Decisiones técnicas

* 📱 **Enfoque Mobile-First y PWA:** La interfaz se diseñó pensando estrictamente en el entorno de un taller, donde es mucho más práctico registrar información desde un teléfono celular que desde una computadora. La arquitectura PWA permite un acceso rápido y una experiencia fluida similar a una app nativa.
* 🔥 **Firebase Firestore:** Se seleccionó Firestore como solución *Serverless* para almacenar la información en la nube de forma segura y veloz. Esto permitió prescindir de la construcción de un backend propio, concentrando los esfuerzos en optimizar la interfaz, la experiencia de usuario y la lógica de cálculo.
* 📈 **Lógica de Utilidad:** La aplicación procesa los costos y cobros ingresados para estimar la rentabilidad de cada tarea. Su propósito no es reemplazar un software contable formal, sino servir como un **asistente administrativo rápido** para la toma de decisiones diarias.

* 

## 🚀 Instalación y Entorno de Desarrollo Local

Si deseas clonar este proyecto para propósitos de desarrollo, sigue estos pasos:

1. Clona el repositorio:
git clone https://github.com/UrielRL1144/taller-pos-pwa.git

2. Instala las dependencias:
npm install

3. Configura las variables de entorno. Crea un archivo `.env` en la raíz del proyecto y agrega tus credenciales públicas de Firebase:
VITE_FIREBASE_API_KEY=tu_api_key
VITE_FIREBASE_AUTH_DOMAIN=tu_dominio.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu_project_id
VITE_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
VITE_FIREBASE_APP_ID=tu_app_id

4. Inicia el servidor de desarrollo:
npm run dev

## 🗺️ Hoja de Ruta (Roadmap)

- [x] **V 1.0:** MVP de registro, tickets y cálculo de rentabilidad diaria/mensual.
- [ ] **V 2.0:** Panel de Administración protegido por autenticación, roles de usuario y gráficos avanzados.
- [ ] **V 3.0:** Integración de módulos administrativos para reprogramación de computadoras automotrices y herramientas de diagnóstico avanzadas.

## 📊 Estado del Proyecto

> 🟡 **Proyecto funcional tipo MVP (Minimum Viable Product).** 
> Desarrollado como una práctica intensiva de *frontend* utilizando `React`, `TypeScript`, `Firebase` y `PWA`. Actualmente es operativo y escalable, con planes de mejora continua en áreas como autenticación, gestión de roles de usuario, generación de reportes y validaciones avanzadas.

---

## 🎓 Qué Aprendí

* ⚛️ **Desarrollo Frontend:** Construcción de una aplicación robusta e interactiva utilizando `React` junto con el tipado estático de `TypeScript`.
* 🔥 **BaaS (Backend as a Service):** Configuración e integración de `Firebase Firestore` como solución de base de datos en la nube.
* 🔐 **Gestión de Entornos:** Manejo seguro y eficiente de variables de entorno en un proyecto moderno estructurado con `Vite`.
* 📱 **UI/UX Mobile-First:** Diseño e implementación de una interfaz completamente responsiva, priorizando la experiencia en dispositivos móviles.
* 📲 **Aplicaciones Web Progresivas:** Configuración de manifiestos y *Service Workers* para establecer la base de una aplicación *PWA* instalable.
* 🧮 **Lógica de Negocio:** Estructuración de algoritmos para el cálculo de costos y utilidades dentro de un flujo operativo y comercial real.
* 🚀 **Despliegue Web:** Publicación y gestión del ciclo de vida de la aplicación en la plataforma `Vercel`.

---

## 🔜 Próximas Mejoras

* [ ] 🛡️ Robustecer y optimizar las validaciones de datos en los formularios.
* [ ] 🔒 Integrar un sistema completo de autenticación de usuarios.
* [ ] 👥 Implementar control de accesos basado en roles básicos (*Administrador* y *Empleado*).
* [ ] 📈 Desarrollar un módulo de analítica para reportes de ingresos diarios y mensuales.
* [ ] 📸 Añadir capturas de pantalla (*screenshots*) de la interfaz al repositorio.
* [ ] 📚 Ampliar y detallar la documentación técnica sobre la arquitectura del proyecto.

---

## 👨‍💻 Autor

**Uriel Ramos Lucio**
*Proyecto independiente orientado a la administración básica de servicios en talleres mecánicos.*

* 🐙 **GitHub:** [@UrielRL1144](https://github.com/UrielRL1144)
* 💼 **LinkedIn:** [Uriel Ramos Lucio](https://www.linkedin.com/in/uriel-ramos-lucio) 
*(Nota: Asegúrate de colocar la URL exacta de tu perfil en el enlace de LinkedIn)*
