# Generates sections/reels-wall.html from the list below (run: python3 build_reels.py)
items = [
 # slug, title, sub (Kunde · Format), wide
 ("beuel-microneedling","Microneedling","Beuel Vital · Beauty-Reel",False),
 ("beuel-powder-brows","Powder Brows","Beuel Vital · Beauty-Reel",False),
 ("lang-kuka","KUKA-Roboteranlage","Ralf Lang Maschinenbau · Imagefilm",True),
 ("beuel-pedikuere","Pediküre & Shellac","Beuel Vital · Beauty-Reel",False),
 ("beuel-fusspflege","Fußpflege & Wellness","Beuel Vital · Beauty-Reel",False),
 ("cleancos-shortfilm","Vertrauen","CleanCos · Kurzfilm",False),
 ("tattoo-cinematic","Cinematic Short","Tattoo-Studio · Reel",False),
 ("sporttreff-hyrox","HYROX-Kurs","Sport Treff Beuel · Kurs-Promo",False),
 ("kenz-cafe","Grand Opening","KENZ Café · Eröffnung",False),
 ("can-restaurant","Restaurant-Image","Can Restaurant · Reel",False),
 ("boxing-marriott","Boxing im Marriott","Ilias Boxing · Reel",False),
 ("cleancos-image","Gründlich erledigen","CleanCos · Imagefilm",False),
 ("carmen-interview","Praxis-Interview","Carmen · Image-Interview",False),
 ("santina-11-jahre","11 Jahre Santina","Haarstube Santina · Event",False),
 ("audi-reel","Audi RS3","Luca · Car-Reel",False),
]
import os
P="assets/projects/weitere/"
li=[]
for i,(s,t,sub,wide) in enumerate(items):
    if not os.path.exists(P+s+".mp4"): continue
    cls="rw__item"+(" rw__item--wide" if wide else "")
    li.append(f'''      <li class="{cls}">
        <button type="button" class="rw__card" data-rw-src="{P}{s}.mp4" data-rw-title="{t}" aria-label="Video abspielen: {t}, {sub}">
          <video class="rw__loop" data-src="{P}{s}-loop.mp4" poster="{P}{s}-poster.webp" muted loop playsinline preload="none" aria-hidden="true"></video>
          <span class="rw__play" aria-hidden="true"></span>
          <span class="rw__cap"><span>{sub}</span>{t}</span>
        </button>
      </li>''')
html=f'''<!-- Weitere Arbeiten (Dez 2026): Video-Wand mit Loops, Klick öffnet das ganze Video mit Ton.
     Wird von build_reels.py erzeugt: Liste dort pflegen, dann python3 build_reels.py && bash build.sh -->
<section class="rw" id="weitere-arbeiten" aria-labelledby="rw-title">
  <div class="container">
    <p class="eyebrow reveal">Mehr Arbeiten</p>
    <h2 class="section-title reveal" id="rw-title">Noch mehr aus dem Schnitt.</h2>
    <ul class="rw__grid">
{chr(10).join(li)}
    </ul>
    <button type="button" class="rw__more" hidden>Alle Videos anzeigen</button>
  </div>
  <dialog class="rw-modal" id="rw-modal" aria-label="Video">
    <button type="button" class="rw-modal__x" data-rw-close aria-label="Schließen">&times;</button>
    <video class="rw-modal__video" controls playsinline preload="none"></video>
  </dialog>
</section>
'''
open("sections/reels-wall.html","w").write(html); print(len(li),"items")
