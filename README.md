# Street Velocity — Dhaka Edition (V18.4)

An original open-world 3D driving, aviation, and on-foot action game set in **Greater Dhaka, Bangladesh** — built with plain HTML, CSS, JavaScript (ES Modules), and offline-bundled **Three.js `0.160.0`** (`vendor/three.module.js`). Zero backend required, zero paid assets, ready for **Vercel**, **GitHub Pages**, and **Android Play Store (Capacitor)**.

## Highlights (V17.0)
- **14km × 14km Greater Dhaka Metropolis:** Hatirjheel, Uttara, Gulshan, Banani, Dhanmondi, Old Dhaka, Mirpur, Purbachal, Buriganga River, Sangsad Bhaban, Metro Rail, Flyovers, Cricket/Football Maidan, 30 Filling Stations, 10 Garages, 12 Helipads & 4 Airport Runways.
- **22 Unlocked Vehicles:** Bengal Valkyrie X, Padma Tempest W16, Meghna Stratos V10, Bengal Sovereign V12 Limousine, Padma Aventis V12, Apex V12 Hypercar, Sylhet Twin-Turbo GT, Dhaka V12 GT, **Bengal Thunder F-16X Fighter Jet**, **Dhaka SkyJet**, **BD Army Chopper**, **Sport Superbike**, **Dhaka Streetfighter 400**, BD Army 4x4 & 6x6 Truck, Dhaka Bus, CNG Auto, Pickup, Ambulance & more.
- **On-Foot Action, 5 Weapons & Martial Arts Combat:**
  - `1` Padma Pistol | `2` Meghna Rifle | `3` Sundarban SMG | `4` Shapla Shotgun | `5` Padma Sniper (Scope Zoom) | `0`/`6` Unarmed
  - **Melee Fighting (Unarmed):** `J`/Click Punch Combo, `U` Heavy Kick, `I`/Right-Click Guard Block
  - **Tactical Shoot Mode:** Right-Click hold or `Tab` for over-the-shoulder aim
  - **Drive-By & Air Cannon:** Press `J` while driving or flying the Fighter Jet / Army Chopper
  - **Custom 3D Hero Portrait Texture** (`assets/hero_face.jpg`) + Modest Bangladeshi Street Pedestrians & NPC Fight-Back AI
- **Rotating Heading-Up Minimap & Clickable Big Map (`M`):** Click to set GPS Waypoint, Double-Click to Fast Travel anywhere (Airport, Helipads, Garages).

## Run Locally
```bash
python -m http.server 8081
# Open http://127.0.0.1:8081/
```

## Deploy to GitHub & Vercel (1 Minute)
```bash
git init
git add .
git commit -m "Street Velocity V18.4 Release"
# Push to your GitHub repo, then import the repo at https://vercel.com/new
# OR deploy directly via CLI:
npx vercel --prod
```

## Wrap for Android Play Store (Capacitor)
```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Street Velocity" "com.streetvelocity.game" --web-dir "."
npx cap add android
npx cap open android
# In Android Studio: Build > Generate Signed Bundle / APK (.aab)
```
