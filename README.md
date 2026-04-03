# RoadBook Reader

Application web multiplateforme (PWA) pour afficher les roadbooks numériques au format OpenRally GPX, comme utilisés dans le rallye-raid.

## Fonctionnalités

- 🗺️ **Affichage Roadbook** : Lecteur vertical avec tulipes et notes (compatible Rally Navigator)
- 📏 **Odomètre GPS** : Calcul automatique de la distance parcourue avec ajustement manuel **+/- 10m**
- 🧭 **CAP** : Affichage du cap GPS en temps réel avec aiguille de boussole
- 🎮 **Télécommande Bluetooth** : Support clavier HID (flèches directionnelles et touches médias)
- 📱 **PWA** : Installable sur iOS/Android, fonctionne hors ligne

## Compatibilité

- Fichiers **OpenRally GPX** exportés depuis [Rally Navigator](https://www.rallynavigator.com/)
- Télécommandes Bluetooth de type **Carpe Iter**, **Remotek** ou tout autre contrôleur HID générique

## Installation

```bash
npm install
npm run dev
```

Ouvrez ensuite `http://localhost:5173` dans votre navigateur.

## Déploiement (GitHub Pages)

```bash
npm run build
# Déployez le contenu du dossier dist/
```

## Contrôles clavier / Télécommande

| Touche              | Action                  |
|---------------------|-------------------------|
| ↑ Flèche Haut       | Waypoint Précédent      |
| ↓ Flèche Bas        | Waypoint Suivant        |
| ← Flèche Gauche     | Odomètre - 10m          |
| → Flèche Droite     | Odomètre + 10m          |
| Track Précédent     | Waypoint Précédent      |
| Track Suivant       | Waypoint Suivant        |
| Volume +            | Odomètre + 10m          |
| Volume -            | Odomètre - 10m          |

## ⚠️ Données personnelles

Les fichiers GPX **ne sont pas** committé dans ce dépôt car ils contiennent des données de position GPS personnelles. Voir `.gitignore`.

## Licence

MIT
