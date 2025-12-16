# TP Visualisation - Arbre de Répertoire D3.js

Visualisation interactive de structures hiérarchiques de répertoires avec deux méthodes D3.js : **Tree Layout** et **Sunburst Chart**.

## 🎓 Auteurs

- **EDMOND Nicolas**
- **GACHET Lois**

**Professeur :** Georges-Pierre BONNEAU

## 🚀 Démarrage Rapide

### 1. Générer le JSON

```bash
# Analyser le répertoire Downloads (par défaut)
python3 generate_tree.py

# Ou spécifier un répertoire
python3 generate_tree.py /chemin/vers/dossier
```

### 2. Lancer le serveur

```bash
python3 -m http.server 8080
```

### 3. Ouvrir l'application

Naviguer vers [http://localhost:8080](http://localhost:8080)

## 📂 Structure du Projet

```
TP-Visualisation/
├── generate_tree.py    # Script Python de génération JSON
├── tree.json          # Structure hiérarchique générée
├── index.html         # Page principale
├── tree.js            # Visualisation 1: Tree Layout
├── treemap.js         # Visualisation 2: Sunburst Chart
├── style.css          # Styles CSS
└── README.md          # Documentation
```

## 🎨 Visualisations

### Tree Layout (Arbre Hiérarchique)

- Dendrogramme vertical interactif
- Collapse/Expand des nœuds au clic
- Badges montrant le nombre d'enfants
- Zoom et navigation

### Sunburst Chart (Diagramme Radial)

- Vue circulaire du centre vers l'extérieur
- Breadcrumb de navigation
- Statistiques en temps réel
- Zoom interactif sur segments
- Bouton Reset

## ⚙️ Configuration

Le script `generate_tree.py` limite automatiquement :

- **Profondeur** : 10 niveaux maximum
- **Enfants** : 15 fichiers/dossiers par répertoire

Pour modifier, éditer les paramètres `max_depth` et `max_children` dans `generate_tree.py`.

## 🛠️ Technologies

- **Python 3** - Génération JSON
- **D3.js v7** - Visualisations
- **HTML5/CSS3** - Interface

## 📝 Notes

Par défaut, le script analyse `/Users/nicolas/Documents/workspace/company-modification-v2`. Pour analyser un autre répertoire, passer le chemin en argument.

## 📄 Licence

Projet académique - 2025
