# Mediciones reales para validar los modelos

Aquí van los datos medidos en el laboratorio físico. Cada archivo usa **las mismas columnas que el CSV que descarga el laboratorio virtual** (ver `plantillas/`), con `laboratorio` en la columna `origen`.

Nombre de archivo: `<experimento>_<dispositivo>_<fecha>.csv`, por ejemplo `diodo_1N4148_2027-02-10.csv`.
Junto a cada CSV, un archivo `.md` con el mismo nombre que diga: instrumento y su incertidumbre, montaje, temperatura ambiente, quién midió y cualquier detalle raro.

Para comparar con los modelos:

```
python3 tools/validate_models.py
```

El script resume los parámetros extraídos de cada conjunto de datos (factor de idealidad, h, β, V_T, etc.) y los compara con los que usa el laboratorio virtual. El protocolo completo está en `docs/VALIDACION.md`.
