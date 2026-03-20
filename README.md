# 🚗 AutoRepair POS & ERP (PWA)

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

**AutoRepair POS** es una Aplicación Web Progresiva (PWA) diseñada específicamente para resolver los problemas de fugas de capital y gestión administrativa en talleres mecánicos automotrices. 

Este sistema automatiza el cálculo de utilidades, separa los costos de refacciones de la mano de obra, e implementa controles psicológicos y financieros para optimizar la rentabilidad del negocio.

## 🎯 Objetivo del Proyecto

En el sector automotriz local, es común que los talleres subsidien los costos de las reparaciones debido a cotizaciones informales, descuentos no rastreados y mezcla de ingresos (piezas vs. mano de obra). 

Esta herramienta actúa como un auditor financiero en tiempo real, ofreciendo una interfaz rápida y robusta (Offline-first) para que el mecánico registre sus órdenes con las manos sucias, mientras el sistema realiza cálculos complejos de rentabilidad en segundo plano.

## ✨ Características Principales (MVP - Versión 1.0)

- **📱 Progressive Web App (PWA):** Instalable en cualquier dispositivo móvil sin pasar por tiendas de aplicaciones. Operación rápida y consumo mínimo de datos.
- **🔌 Arquitectura Offline-First:** Funcionalidad ininterrumpida incluso sin conexión a internet. Los datos se sincronizan con la nube una vez que se recupera la señal.
- **💰 Motor de Cálculos Financieros:**
  - Separación automática de "Ganancia por Mano de Obra" vs. "Margen de Refacciones".
  - Cálculo de la "Raya" (sueldo base) de los empleados descontada de la utilidad bruta.
  - Rastreo estricto de descuentos para mostrar el impacto mensual de las "fugas de capital".
- **📊 Cortes de Caja Dinámicos:** Generación instantánea de cortes diarios y resúmenes mensuales con alertas de rentabilidad.
- **🔒 Seguridad Perimetral:** Reglas de validación en Firestore y restricciones de dominio para proteger la base de datos de accesos no autorizados.

## 🛠️ Stack Tecnológico

- **Frontend:** React.js + TypeScript
- **Build Tool:** Vite (con plugin PWA)
- **Estilos:** Tailwind CSS (Soporte nativo para Dark Mode)
- **Base de Datos:** Firebase Firestore
- **Infraestructura & CI/CD:** Vercel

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

## 👨‍💻 Autor

**Uriel**
*Ingeniero Informático | Desarrollador de Software* [Visitar perfil de GitHub](https://github.com/UrielRL1144)
