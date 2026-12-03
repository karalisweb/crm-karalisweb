#!/usr/bin/env python3
"""
v3.142 — Prepara la copia della sera dall'artifact «Commenti LinkedIn» al CRM.

Legge i file con le risposte degli strumenti dell'artifact (db_list persone, db_query post, db_get config/linkedin),
salvati dall'agente, e scrive il JSON da mandare con:  ~/.karalisweb/crm-agenti.sh specchio FILE.json

  python3 -I scripts/specchio-prepara.py --persone F1 --post F2 --linkedin F3 --out copia.json [--fai]

Senza --fai il CRM dice solo cosa entrerebbe. Dei post tiene solo i campi che servono (niente bozze né estratti).
"""
import argparse
import json

CAMPI_POST = ("profilo", "autore", "stato", "link", "quando", "data", "testoFinale", "risposta", "rispostaTesto")


def documenti(percorso):
    """Ogni riga che è un oggetto JSON: {"data":…, "id":…} per db_list/db_query, il documento nudo per db_get."""
    docs = []
    with open(percorso, encoding="utf-8") as f:
        for riga in f:
            riga = riga.strip()
            if not riga.startswith("{"):
                continue
            try:
                o = json.loads(riga)
            except ValueError:
                continue
            if isinstance(o, dict) and isinstance(o.get("data"), dict) and "id" in o:
                d = dict(o["data"])
                d.setdefault("id", o["id"])
                docs.append(d)
            elif isinstance(o, dict) and "notice" not in o and "results" not in o:
                docs.append(o)
    return docs


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--persone", required=True)
    a.add_argument("--post", required=True)
    a.add_argument("--linkedin")
    a.add_argument("--out", required=True)
    a.add_argument("--fai", action="store_true")
    x = a.parse_args()

    persone = [p for p in documenti(x.persone) if p.get("profilo") and p.get("nome")]
    post = [{k: p.get(k) for k in CAMPI_POST if k in p} for p in documenti(x.post) if p.get("stato") == "commentato"]
    linkedin = {}
    if x.linkedin:
        for d in documenti(x.linkedin):
            if "conns" in d or "subs" in d:
                linkedin = {"conns": d.get("conns", ""), "subs": d.get("subs", "")}
    with open(x.out, "w", encoding="utf-8") as f:
        json.dump({"persone": persone, "post": post, "linkedin": linkedin, "fai": x.fai}, f, ensure_ascii=False)
    print(f"persone {len(persone)}, post commentati {len(post)}, linkedin {'sì' if linkedin else 'no'}, fai {x.fai} → {x.out}")


if __name__ == "__main__":
    main()
