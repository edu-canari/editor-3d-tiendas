# Editor 3D de Tiendas y Espacios Comerciales (WebGL / HTML5)

Aplicación web interactiva de gráficos 3D para diseñar, distribuir y evaluar planos de tiendas comerciales (caso aplicado: tienda de celulares), desarrollada para la asignatura de **Computación Gráfica (IIAD65)** – EPIS – UNAJMA (Semestre 2026-II).

## 1. Algoritmos y Técnicas 3D Implementadas por el Grupo
- **Transformaciones Afines 3D:** Matrices homogéneas $4 \times 4$ programadas desde cero (`traslación`, `rotación en eje Y`, `escalado` y composición $M = T \cdot R_y \cdot S$).
- **Pipeline Gráfico 3D:** Transformación de vértices del espacio local al espacio mundo, matriz de vista (`lookAt`), proyección perspectiva (vista 3D) y proyección ortográfica (vista Planta).
- **Detección de Superficies Visibles:** Prueba de profundidad (*Z-buffer* por hardware WebGL), descarte de caras ocultas (*Back-face culling*) y ocultamiento dinámico de muros frontales según posición de cámara.
- **Interacción y Selección 3D:** *Raycasting* inverso desde coordenadas de pantalla $(x, y)$ hacia el plano del piso $Y = 0$ y ajuste magnético a cuadrícula (*Snap*).

## 2. Cómo Ejecutar el Proyecto (Lab. 05 o PC local)
No requiere compilación ni dependencias externas pesadas:
1. Clonar el repositorio:
   ```bash
   git clone <>