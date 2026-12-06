<div align="center">

# 🗺️ La Papeterie - BlueMap

**Pack de ressources réservé à BlueMap : la carte web affiche les portes, routes, machines et totems des mods La Papeterie, en 64x64, avec Faithful 64x pour les blocs vanilla.**

![Minecraft](https://img.shields.io/badge/Minecraft-1.20.1-62B47A)
![BlueMap](https://img.shields.io/badge/BlueMap-5.x-2E6BC6)
![Textures](https://img.shields.io/badge/textures-64x64-8A5CF6)
![Langue](https://img.shields.io/badge/langue-fran%C3%A7ais-1F3E8C)
![Côté](https://img.shields.io/badge/c%C3%B4t%C3%A9-serveur%20(BlueMap)-555555)

</div>

---

## Sommaire

- [Fonctionnalités](#-fonctionnalités)
- [Installation](#-installation)
- [Prise en main](#-prise-en-main)
- [Commandes et configuration](#-commandes-et-configuration)
- [Compiler depuis les sources](#-compiler-depuis-les-sources)
- [La suite La Papeterie](#-la-suite-la-papeterie)
- [Crédits et licence](#-crédits-et-licence)

## ✨ Fonctionnalités

BlueMap lit les modèles JSON des jars de mods, mais pas les modèles OBJ, les `BlockEntityRenderer` ni les modèles calculés en Java : ces blocs restent invisibles sur la carte. Ce pack leur donne des modèles JSON simplifiés, aux mêmes chemins `assets/<modid>/blockstates|models` que les mods.

### 🚪 Portes (MalisisDoors)

- Toutes les portes à modèle OBJ converties en cubes (bois vanilla, chalet, rideaux…), toujours dessinées fermées.
- Trappes et portillons sur les gabarits vanilla (`template_trapdoor`, `template_fence_gate`).
- Grandes portes 3x3 et 4x5, porte high-tech et porte de garage : un panneau texturé couvrant toute la porte, posé sur le bloc principal.
- Trappe et échelle rouillées ; porte camouflable rendue en porte de chêne vanilla.

### 🛣️ Routes (FlenixRoads)

- Routes, trottoirs et surfaces en dalles de la bonne hauteur (0 à 15) avec la texture du bloc.
- Peintures au sol (lignes, doubles lignes, icônes, lettres et chiffres) en décalque posé sur le bloc.

### ⚡ Machines et décor

- **Electricity** : batterie, four électrique, générateurs 50 V et 200 V, panneau solaire (modèles OBJ convertis en cubes).
- **ArchitectureCraft** : établi de sciage simplifié ; les formes deviennent des blocs pleins (forme et matériau ne sont pas lisibles par BlueMap).
- **CinemaTV** : verres posés.
- **Véhicules** : totem des prix et ses parties, en bloc gris plein.

### 🎨 Textures et génération

- Aucune texture copiée : le pack réutilise les textures 64x64 des jars des mods et celles de Faithful 64x pour les blocs vanilla.
- Pack généré et vérifié par script (JSON, modèles, textures) depuis les dépôts des mods.
- Liste complète, bloc par bloc, avec la raison et la solution : [BLOCS.md](BLOCS.md) (et `blocs.json`).

Hors de portée d'un pack : rails et trains de MTR (ce ne sont pas des blocs), contenu des écrans, prix du totem, articles posés sur les meubles.

## 📦 Installation

Sur le **serveur** où tourne BlueMap (mod ou plugin), dossier `config/bluemap/resourcepacks/` (`plugins/BlueMap/resourcepacks/` pour un plugin) :

1. Copier **Faithful 64x** pour 1.20.1 (le zip, tel quel).
2. Copier **LaPapeterie-BlueMap-Pack.zip** (le zip de ce dépôt, ou le dossier `pack/` zippé).
3. Les **jars des mods** La Papeterie doivent être dans le dossier `mods/` du serveur (BlueMap les lit tout seul). Pour un BlueMap hors du serveur, copier aussi les jars dans `resourcepacks/`.
4. Relancer BlueMap puis refaire le rendu : `/bluemap purge <carte>` ou `/bluemap reload` puis `/bluemap update`.

BlueMap charge les packs par ordre alphabétique, le dernier gagnant : « LaPapeterie-BlueMap-Pack » passe après « Faithful 64x », ce qui est l'ordre voulu.

## 🎮 Prise en main

Rien à faire en jeu : ouvrir la carte web après le rendu. Les blocs concernés apparaissent sous leur forme simplifiée.

## 💬 Commandes et configuration

Aucune configuration propre. Commandes BlueMap utiles : `/bluemap reload`, `/bluemap update <monde>`, `/bluemap purge <carte>`.

## 🛠️ Compiler depuis les sources

Le pack est généré par Node à partir des dépôts des mods (rangés comme dans le dossier « Minecraft Mods » de la suite : `LaPapeterie-*` et `Bready/LaPapeterie-*`) :

```powershell
node BlueMap/LaPapeterie-BlueMap-Pack/tools/gen.js
node BlueMap/LaPapeterie-BlueMap-Pack/tools/verify.js
```

- `tools/gen.js` écrit `pack/`, `BLOCS.md` et `blocs.json`. Les modèles OBJ sont découpés en morceaux connexes, chacun devient un cube avec les UV de sa plus grande face.
- `verify.js` contrôle les JSON, les modèles et les textures (textures vanilla vérifiées avec la liste `tools/.vanilla.txt`, tirée du jar client 1.20.1).

## 🧩 La suite La Papeterie

La Papeterie est une suite de mods développée par **Bready**, en collaboration avec **Yahiito**. Les projets restent indépendants : leurs dépendances sont indiquées dans chaque dépôt.

| Mod | Auteur | Description |
|---|---|---|
| [La Papeterie - ArchitectureCraft](https://github.com/Bready214/LaPapeterie-ArchitectureCraft) | Bready | Portage 1.20.1 d'ArchitectureCraft : toits, colonnes, arches, fenêtres, escaliers… |
| [La Papeterie - BlueMap](https://github.com/Yahiito/LaPapeterie-BlueMap) | Yahiito | Pack de ressources pour que la carte BlueMap affiche les blocs des mods La Papeterie. |
| [La Papeterie - Casino](https://github.com/Bready214/LaPapeterie-Casino) | Bready | Jetons de casino et caisse de change pour MineVegas Casino. |
| [La Papeterie - CinemaTV](https://github.com/Bready214/LaPapeterie-CinemaTV) | Bready | Écrans de cinéma et télévisions avec un OS intégré et un navigateur web. |
| [La Papeterie - ColonyLife](https://github.com/Bready214/LaPapeterie-ColonyLife) | Bready | Citoyens MineColonies vivants : discussions par IA, mémoire, affinité. |
| [La Papeterie - EarthHudFix](https://github.com/Bready214/LaPapeterie-EarthHudFix) | Bready | Masque les lignes de debug d'Earth Platform quand l'écran F3 est fermé. |
| [La Papeterie - Économie](https://github.com/Yahiito/LaPapeterie-Economie) | Yahiito | Euros, comptes bancaires, cartes bancaires avec code, distributeurs. |
| [La Papeterie - Electricity](https://github.com/Bready214/LaPapeterie-Electricity) | Bready | Électricité réaliste : volts, ampères, câbles, générateurs, batteries et machines. |
| [La Papeterie - EssentialsX](https://github.com/Yahiito/LaPapeterie-EssentialsX) | Yahiito | Commandes essentielles (téléportation, admin, chat, modération) avec rôles et permissions. |
| [La Papeterie - FlenixRoads](https://github.com/Bready214/LaPapeterie-FlenixRoads) | Bready | Portage 1.20.1 de FlenixRoads : routes à hauteur variable, peintures au sol, trottoirs. |
| [La Papeterie - MalisisDoors](https://github.com/Bready214/LaPapeterie-MalisisDoors) | Bready | Portage 1.20.1 de MalisisDoors : portes animées et coulissantes, rideaux, digicode… |
| [La Papeterie - MinePhone](https://github.com/Bready214/LaPapeterie-MinePhone) | Bready | Téléphones fonctionnels : carte SIM, appels, messages, photos, store d'applications, MineChats. |
| [La Papeterie - MTR](https://github.com/Yahiito/LaPapeterie-MTR) | Yahiito | Addon Minecraft Transit Railway : rails tout droit et rapides, styles de voie, rames, écrans et annonces de gare. |
| [La Papeterie - NoCraft](https://github.com/Yahiito/LaPapeterie-NoCraft) | Yahiito | Désactivation des recettes de craft en jeu, par recette ou par mod. |
| [La Papeterie - PersoManager](https://github.com/Bready214/LaPapeterie-PersoManager) | Bready | Création et personnalisation du personnage (taille, carrure, tête, couleur, nom RP). |
| [La Papeterie - Temps](https://github.com/Yahiito/LaPapeterie-Temps) | Yahiito | Durée des journées réglable, soleil qui se couche plus tard l'été, calendrier du monde commun aux mods. |
| [La Papeterie - Véhicules](https://github.com/Yahiito/LaPapeterie-Vehicules) | Yahiito | Addon Immersive Vehicles : stations-service, radars, avis de contravention, cartes grises. |
| [La Papeterie - WorldGuard](https://github.com/Yahiito/LaPapeterie-WorldGuard) | Yahiito | Régions protégées avec flags, membres et règles pour chaque mod installé. |

## 📄 Crédits et licence

- Blocs vanilla : pack **[Faithful 64x](https://faithfulpack.net/)** par l'équipe Faithful, à télécharger séparément ([licence Faithful](https://faithfulpack.net/license)) ; aucun de ses fichiers n'est inclus ici.
- Modèles dérivés des mods de la suite (MalisisDoors, Electricity, FlenixRoads, ArchitectureCraft, CinemaTV, Véhicules) et de leurs auteurs d'origine.
- Carte : [BlueMap](https://bluemap.bluecolored.de/) de Blue (Lukas Rieger), projet non affilié.
- Développé par **Yahiito** pour la suite La Papeterie. Tous droits réservés.
