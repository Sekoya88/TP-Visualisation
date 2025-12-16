#!/usr/bin/env python3
"""
Script de génération d'arbre de fichiers au format JSON pour D3.js
Parcourt récursivement un répertoire et génère tree.json

Usage: python3 generate_tree.py [chemin_repertoire]
"""

import os
import sys
import json
from pathlib import Path


def generate_tree(path, depth=0, max_depth=10, max_children=15):
    """
    Génère une structure arborescente récursive d'un répertoire.
    
    Args:
        path: Chemin du fichier ou répertoire à analyser
        depth: Profondeur actuelle (pour limiter la récursion)
        max_depth: Profondeur maximum (par défaut 3)
        max_children: Nombre maximum d'enfants par nœud (par défaut 15)
        
    Returns:
        dict: Structure hiérarchique compatible D3.js avec:
              - name: nom du fichier/dossier
              - type: "file" ou "directory"
              - path: chemin absolu complet
              - extension: extension du fichier (si applicable)
              - children: liste des enfants (si directory)
    """
    path_obj = Path(path)
    
    # Vérifier que le chemin existe
    if not path_obj.exists():
        raise FileNotFoundError(f"Le chemin {path} n'existe pas")
    
    # Structure de base du nœud
    node = {
        "name": path_obj.name or str(path_obj),
        "path": str(path_obj.absolute())
    }
    
    try:
        if path_obj.is_dir():
            # C'est un répertoire
            node["type"] = "directory"
            children = []
            
            # Vérifier si on a atteint la profondeur maximale
            if depth >= max_depth:
                node["children"] = []
                node["truncated"] = True
                node["message"] = f"Profondeur maximale atteinte ({max_depth})"
                return node
            
            try:
                # Parcourir les enfants
                all_items = sorted(path_obj.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))
                
                # Limiter le nombre d'items
                items_to_process = all_items[:max_children]
                has_more = len(all_items) > max_children
                
                for child in items_to_process:
                    # Ignorer les fichiers cachés (commençant par .)
                    if not child.name.startswith('.'):
                        try:
                            child_node = generate_tree(child, depth + 1, max_depth, max_children)
                            children.append(child_node)
                        except PermissionError:
                            # Ajouter un nœud d'erreur pour les fichiers inaccessibles
                            children.append({
                                "name": child.name,
                                "type": "error",
                                "path": str(child.absolute()),
                                "error": "Permission refusée"
                            })
                        except Exception as e:
                            # Autres erreurs
                            children.append({
                                "name": child.name,
                                "type": "error",
                                "path": str(child.absolute()),
                                "error": str(e)
                            })
                
                node["children"] = children
                
                # Indiquer s'il y a plus d'items
                if has_more:
                    node["truncated"] = True
                    node["totalItems"] = len(all_items)
                    node["shownItems"] = len(items_to_process)
                    node["message"] = f"Affichage de {len(items_to_process)} sur {len(all_items)} éléments"
                
            except PermissionError:
                node["children"] = []
                node["error"] = "Permission refusée pour lire le contenu"
                
        else:
            # C'est un fichier
            node["type"] = "file"
            
            # Extraire l'extension
            extension = path_obj.suffix
            if extension:
                node["extension"] = extension.lower().lstrip('.')
            else:
                node["extension"] = ""
            
            # Ajouter la taille du fichier
            try:
                node["size"] = path_obj.stat().st_size
            except:
                node["size"] = 0
                
    except PermissionError:
        node["type"] = "error"
        node["error"] = "Permission refusée"
    except Exception as e:
        node["type"] = "error"
        node["error"] = str(e)
    
    return node


def main():
    """Point d'entrée principal du script"""
    
    # Déterminer le répertoire à analyser
    if len(sys.argv) > 1:
        target_dir = sys.argv[1]
    else:
        # Par défaut: /Users/nicolas/Documents/workspace/company-modification-v2
        target_dir = "/Users/nicolas/Documents/workspace/company-modification-v2"
        print(f"📂 Aucun chemin spécifié, utilisation du répertoire par défaut: {target_dir}")
    
    # Vérifier que le chemin existe
    if not os.path.exists(target_dir):
        print(f"❌ Erreur: Le chemin '{target_dir}' n'existe pas!")
        print(f"💡 Usage: python3 generate_tree.py [chemin_repertoire]")
        sys.exit(1)
    
    print(f"🔍 Analyse du répertoire: {os.path.abspath(target_dir)}")
    
    try:
        # Générer l'arbre
        tree = generate_tree(target_dir)
        
        # Sauvegarder dans tree.json
        output_file = "tree.json"
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(tree, f, indent=2, ensure_ascii=False)
        
        print(f"✅ Fichier JSON généré avec succès: {output_file}")
        
        # Afficher un aperçu
        print("\n📊 Aperçu de la structure:")
        preview = json.dumps(tree, indent=2, ensure_ascii=False)
        if len(preview) > 1000:
            print(preview[:1000])
            print("\n... (tronqué, voir tree.json pour la version complète)")
        else:
            print(preview)
            
    except Exception as e:
        print(f"❌ Erreur lors de la génération: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
