"""Convierte la salida de reemplazos-quitados.sql (psql -A -F '|' -t) en la tabla del doc.

    psql ... -A -F '|' -t < scripts/sql/reemplazos-quitados.sql | python3 scripts/sql/reemplazos-a-md.py
"""
import json
import sys

NIVEL = {"1": "1 · mismo equipo o menos", "2": "2 · peso corporal o mancuernas", "a mano": "**elegir a mano**"}
print("| Ejercicio quitado | Equipo antes | Familia | Nivel | Propuesta | Equipo de la propuesta |")
print("|---|---|---|---|---|---|")
for line in sys.stdin:
    line = line.rstrip("\n")
    if not line:
        continue
    quitado, antes, familia, nivel, prop, eq, _conf, _pid, _qid = line.split("|")
    eq_txt = ", ".join(json.loads(eq)) if eq else ""
    if prop and not eq_txt:
        eq_txt = "peso corporal"
    print(f"| {quitado} | {antes or '—'} | `{familia}` | {NIVEL[nivel]} | {prop or '—'} | {eq_txt or '—'} |")
