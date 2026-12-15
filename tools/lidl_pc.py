"""Fetches new Lidl Plus receipts from LL's PC and sends them to LukaAPP (Food jar › New Lidl receipts).

Lidl refuses these requests from Supabase's servers, so they run here, from a home connection.
The Lidl login stays on the server: this script asks the LukaAPP function lidl-import for a short-lived
access token, reads the receipt list from Lidl, and sends the new receipts back to that function.
Run by Windows Task Scheduler every 4 days. Needs: pip install requests.
The key for the function is in %LOCALAPPDATA%\\LukaAPP\\lidl_key.txt (never in OneDrive or the repo).
"""
import json, os, sys, time
import requests

FN = "https://psrjhqfppzmejcdhlxaw.supabase.co/functions/v1/lidl-import"
ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzcmpocWZwcHptZWpjZGhseGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NzI1OTksImV4cCI6MjExMTU0ODU5OX0.p2UvKMzQtKpAONMPKwMsohS83Uq8XADZ-yBeHstQqz0"  # public anon key, same as config.js
TICKETS = "https://tickets.lidlplus.com/api"
KEY_FILE = os.path.join(os.environ.get("LOCALAPPDATA", os.path.expanduser("~")), "LukaAPP", "lidl_key.txt")


def fn(body):
    with open(KEY_FILE, encoding="utf-8") as f:
        key = f.read().strip()
    r = requests.post(FN, json=body, timeout=60, headers={"Authorization": "Bearer " + ANON, "x-lidl-key": key})
    r.raise_for_status()
    return r.json()


def main():
    probe = "--probe" in sys.argv  # only report counts, send nothing
    t = fn({"mode": "token"})
    h = {"Authorization": "Bearer " + t["access_token"], "App-Version": "999.99.9", "Operating-System": "iOs",
         "App": "com.lidl.eci.lidl.plus", "Accept-Language": t["language"]}
    known, start, country = set(t["known"]), t["from"], t["country"]
    s = requests.Session()
    fresh = []
    for page in range(1, 21):
        r = s.get(f"{TICKETS}/v2/{country}/tickets", params={"pageNumber": page, "onlyFavorite": "false"}, headers=h, timeout=30)
        r.raise_for_status()
        j = r.json()
        items = j.get("items") or []
        fresh += [x for x in items if str(x.get("date", ""))[:10] >= start and str(x.get("id")) not in known]
        if not items or str(items[-1].get("date", ""))[:10] < start or page * (j.get("size") or len(items)) >= (j.get("totalCount") or 0):
            break
    tickets = []
    for x in fresh:
        d = None
        for v in ("v3", "v2"):
            r = s.get(f"{TICKETS}/{v}/{country}/tickets/{x['id']}", headers=h, timeout=30)
            if r.ok:
                d = r.json(); break
        if d is None:
            raise RuntimeError(f"Lidl {r.status_code} reading a receipt")
        d.setdefault("id", x["id"]); d.setdefault("date", x.get("date")); d.setdefault("totalAmount", x.get("totalAmount"))
        tickets.append(d)
        time.sleep(0.5)
    if probe:
        print(json.dumps({"new_receipts": len(tickets), "keys": sorted(tickets[0].keys()) if tickets else []}))
        return
    print(json.dumps(fn({"mode": "ingest", "tickets": tickets})))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # tell the app the run failed (shown in the Food jar tab)
        msg = f"PC: {type(e).__name__}: {e}"[:300]
        print(msg)
        try:
            if "--probe" not in sys.argv:
                fn({"mode": "ingest", "error": msg})
        except Exception:
            pass
        sys.exit(1)
