import json, random, csv, sys
from datetime import date, timedelta
R = random.Random(2026)
OUT = sys.argv[1]
TODAY = date(2026, 11, 17)

# id, name, city, division, lat, lng, weight (approximate demo coordinates, not official)
T = [
 ("turag","Turag","Dhaka","Dhaka",23.8790,90.3700,6),
 ("uttara-w","Uttara West","Dhaka","Dhaka",23.8759,90.3795,5),
 ("uttara-e","Uttara East","Dhaka","Dhaka",23.8750,90.4010,4),
 ("mirpur","Mirpur Model","Dhaka","Dhaka",23.8069,90.3685,8),
 ("pallabi","Pallabi","Dhaka","Dhaka",23.8250,90.3650,4),
 ("kafrul","Kafrul","Dhaka","Dhaka",23.7950,90.3850,3),
 ("gulshan","Gulshan","Dhaka","Dhaka",23.7925,90.4078,7),
 ("banani","Banani","Dhaka","Dhaka",23.7937,90.4066,4),
 ("badda","Badda","Dhaka","Dhaka",23.7806,90.4261,5),
 ("rampura","Rampura","Dhaka","Dhaka",23.7600,90.4220,3),
 ("khilgaon","Khilgaon","Dhaka","Dhaka",23.7510,90.4290,3),
 ("tejgaon","Tejgaon","Dhaka","Dhaka",23.7590,90.3930,4),
 ("dhanmondi","Dhanmondi","Dhaka","Dhaka",23.7461,90.3742,6),
 ("mohammadpur","Mohammadpur","Dhaka","Dhaka",23.7583,90.3585,5),
 ("motijheel","Motijheel","Dhaka","Dhaka",23.7330,90.4172,8),
 ("paltan","Paltan","Dhaka","Dhaka",23.7340,90.4130,4),
 ("lalbagh","Lalbagh","Dhaka","Dhaka",23.7190,90.3890,3),
 ("kotwali-dhk","Kotwali (Old Dhaka)","Dhaka","Dhaka",23.7100,90.4070,4),
 ("jatrabari","Jatrabari","Dhaka","Dhaka",23.7100,90.4350,5),
 ("demra","Demra","Dhaka","Dhaka",23.7240,90.4800,2),
 ("savar","Savar","Savar","Dhaka",23.8583,90.2667,3),
 ("keraniganj","Keraniganj","Keraniganj","Dhaka",23.6900,90.3600,2),
 ("tongi","Tongi","Gazipur","Dhaka",23.8900,90.4000,3),
 ("gazipur","Gazipur Sadar","Gazipur","Dhaka",23.9999,90.4203,2),
 ("narayanganj","Narayanganj Sadar","Narayanganj","Dhaka",23.6238,90.5000,3),
 ("ctg-kotwali","Kotwali","Chattogram","Chattogram",22.3380,91.8340,4),
 ("panchlaish","Panchlaish","Chattogram","Chattogram",22.3600,91.8300,3),
 ("pahartali","Pahartali","Chattogram","Chattogram",22.3700,91.8000,2),
 ("double-mooring","Double Mooring","Chattogram","Chattogram",22.3270,91.8100,3),
 ("coxs","Cox's Bazar Sadar","Cox's Bazar","Chattogram",21.4500,91.9700,1),
 ("cumilla","Cumilla Kotwali","Cumilla","Chattogram",23.4600,91.1800,2),
 ("sylhet","Sylhet Kotwali","Sylhet","Sylhet",24.8949,91.8687,3),
 ("rajshahi","Boalia","Rajshahi","Rajshahi",24.3636,88.6000,2),
 ("bogura","Bogura Sadar","Bogura","Rajshahi",24.8510,89.3700,1),
 ("khulna","Sonadanga","Khulna","Khulna",22.8030,89.5400,2),
 ("barishal","Barishal Kotwali","Barishal","Barishal",22.7010,90.3700,1),
 ("rangpur","Rangpur Kotwali","Rangpur","Rangpur",25.7460,89.2500,1),
 ("mymensingh","Mymensingh Kotwali","Mymensingh","Mymensingh",24.7539,90.4073,2),
]
thanas=[]
for i,(id_,name,city,div,lat,lng,w) in enumerate(T):
    thanas.append(dict(id=id_,name=name,city=city,division=div,lat=lat,lng=lng,
        phone="+880 1700-000-%03d"%(101+i)))
weights=[t[6] for t in T]

MALE=["Rahim","Karim","Hasan","Imran","Tanvir","Sabbir","Rafiq","Mahmud","Shakil","Nayeem","Arif","Faisal","Jamal","Kamal","Masud","Sohel","Rubel","Tareq","Habib","Ashik"]
FEMALE=["Nusrat","Farhana","Sumaiya","Tasnim","Mou","Rima","Shabnam","Jannat","Sadia","Afsana","Nasrin","Lamia","Tania","Mim","Shirin"]
LAST=["Ahmed","Hossain","Islam","Khan","Rahman","Chowdhury","Akter","Begum","Mia","Sarker","Uddin","Talukder","Das","Roy","Sheikh"]
DEV=[("Samsung","Galaxy A15"),("Samsung","Galaxy A34"),("Xiaomi","Redmi Note 13"),("Xiaomi","Redmi 12"),("Walton","Primo R9"),("Symphony","Z60"),("Apple","iPhone 13"),("Realme","C55"),("Oppo","A58"),("Vivo","Y27"),("Infinix","Hot 40"),("Tecno","Spark 20")]
TAC=["35678912","35402311","86452105","35291408","35829406","86934705","35113210","35740909"]

def luhn_check(body14):
    s=0
    for i,ch in enumerate(body14):
        d=int(ch)
        if i%2==1:
            d*=2
            if d>9: d-=9
        s+=d
    return (10-(s%10))%10
def mk_imei(tac):
    body=tac+"".join(str(R.randint(0,9)) for _ in range(6))
    return body+str(luhn_check(body))
def valid(v):
    if len(v)!=15 or not v.isdigit(): return False
    s=0
    for i,ch in enumerate(v):
        d=int(ch)
        if i%2==1:
            d*=2
            if d>9: d-=9
        s+=d
    return s%10==0

# statuses: 38 verified, 9 under_review, 14 pending, 39 none
statuses=["verified"]*38+["under_review"]*9+["pending"]*14+[None]*39
R.shuffle(statuses)
records=[]; used=set()
FIXED="356789123456780"          # sample IMEI (Luhn-valid)
assert valid(FIXED)
for n in range(100):
    th=thanas[0] if n==0 else R.choices(thanas,weights=weights)[0]
    fem=R.random()<0.4
    name=R.choice(FEMALE if fem else MALE)+" "+R.choice(LAST)
    phone="017%08d"%(n+1)   # obviously synthetic: 01700000001..
    phone=phone[:5]+"-"+phone[5:]
    brand,model=R.choice(DEV)
    imei=FIXED if n==0 else mk_imei(R.choice(TAC))
    while imei in used: imei=mk_imei(R.choice(TAC))
    used.add(imei)
    st="verified" if n==0 else statuses[n-1] if n-1<len(statuses) else None
    lat=th["lat"]+R.uniform(-0.012,0.012); lng=th["lng"]+R.uniform(-0.012,0.012)
    rep=None
    if st:
        inc=TODAY-timedelta(days=R.randint(2,120))
        rep=dict(status=st,type=R.choice(["lost","stolen"]) if n else "stolen",
                 incidentDate=inc.isoformat(),
                 gdNumber="DEMO-%s-%03d"%(th["id"].split("-")[0].upper()[:4],R.randint(100,999)),
                 gdDate=(inc+timedelta(days=R.randint(0,3))).isoformat(),thana=th["id"])
    records.append(dict(id="U%03d"%(n+1),name=name,phone=phone,
        home=dict(lat=round(lat,5),lng=round(lng,5),thana=th["id"]),
        device=dict(imei=imei,brand=brand,model=model),report=rep))
records[0]["name"]="Rahim Sarker"
records[0]["report"]["gdNumber"]="DEMO-TURAG-125"
records[0]["report"]["thana"]="turag"
records[0]["home"]["thana"]="turag"
pend=[r for r in records if r["report"] and r["report"]["status"]=="pending"][0]
under=[r for r in records if r["report"] and r["report"]["status"]=="under_review"][0]
clean=[r for r in records if not r["report"]][0]
data=dict(today=TODAY.isoformat(),thanas=thanas,records=records,
  samples=dict(verified=FIXED,pending=pend["device"]["imei"],review=under["device"]["imei"],clean=clean["device"]["imei"]))
json.dump(data,open(OUT+"/demo_dataset_100.json","w"),ensure_ascii=False,indent=1)
with open(OUT+"/demo_dataset_100.csv","w",newline="",encoding="utf-8") as f:
    w=csv.writer(f); w.writerow(["id","name","phone","imei","brand","model","status","type","gd_number","gd_date","incident_date","gd_station","station_city"])
    tm={t["id"]:t for t in thanas}
    for r in records:
        p=r["report"]; t=tm[p["thana"]] if p else None
        w.writerow([r["id"],r["name"],r["phone"],r["device"]["imei"],r["device"]["brand"],r["device"]["model"],
            p["status"] if p else "no_report",p["type"] if p else "",p["gdNumber"] if p else "",p["gdDate"] if p else "",p["incidentDate"] if p else "",
            (t["name"]+" Police Station") if t else "",t["city"] if t else ""])
from collections import Counter
print(Counter((r["report"] or {}).get("status","none") for r in records), len(records), all(valid(r["device"]["imei"]) for r in records))
print(data["samples"])
