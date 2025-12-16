/**
 * tree.js - Visualisation 1: Tree Layout AMÉLIORÉ (Vertical avec Collapse/Expand)
 * Version optimisée pour la lisibilité avec interactions claires
 */

// Configuration du Tree Layout
const treeConfig = {
    width: 1400,
    height: 900,
    margin: { top: 40, right: 20, bottom: 20, left: 20 }
};

let treeRoot;
let treeSvg;
let treeG;
let i = 0;

/**
 * Initialise et dessine le Tree Layout
 */
function initTreeLayout() {
    // Charger les données JSON
    d3.json("tree.json").then(data => {
        drawTree(data);
    }).catch(error => {
        console.error("Erreur lors du chargement de tree.json:", error);
        document.getElementById('tree-container').innerHTML =
            '<p class="error">❌ Erreur: Impossible de charger tree.json. Assurez-vous d\'avoir exécuté generate_tree.py</p>';
    });
}

/**
 * Dessine l'arbre hiérarchique vertical avec collapse/expand
 */
function drawTree(data) {
    const container = document.getElementById('tree-container');
    const width = treeConfig.width;
    const height = treeConfig.height;

    // Créer le SVG
    treeSvg = d3.select('#tree-container')
        .append('svg')
        .attr('width', '100%')
        .attr('height', height)
        .attr('viewBox', [0, 0, width, height]);

    treeG = treeSvg.append('g')
        .attr('transform', `translate(${width / 2}, ${treeConfig.margin.top})`);

    // Créer la hiérarchie D3
    treeRoot = d3.hierarchy(data);
    treeRoot.x0 = 0;
    treeRoot.y0 = 0;

    // Replier tous les enfants initialement sauf le premier niveau
    if (treeRoot.children) {
        treeRoot.children.forEach(collapse);
    }

    update(treeRoot);

    // Ajouter le zoom
    const zoom = d3.zoom()
        .scaleExtent([0.3, 3])
        .on('zoom', (event) => {
            treeG.attr('transform', event.transform);
        });

    treeSvg.call(zoom);
}

/**
 * Replie récursivement un nœud
 */
function collapse(d) {
    if (d.children) {
        d._children = d.children;
        d._children.forEach(collapse);
        d.children = null;
    }
}

/**
 * Met à jour l'affichage de l'arbre
 */
function update(source) {
    const duration = 750;
    const treeHeight = treeConfig.height - treeConfig.margin.top - treeConfig.margin.bottom;

    // Créer le layout avec espacement généreux
    const treeLayout = d3.tree()
        .size([treeConfig.width - 200, treeHeight])
        .separation((a, b) => (a.parent == b.parent ? 1.5 : 2));

    // Appliquer le layout
    const nodes = treeLayout(treeRoot);
    const nodesList = nodes.descendants();
    const linksList = nodes.links();

    // Normaliser la profondeur
    nodesList.forEach(d => {
        d.y = d.depth * 120; // Espacement vertical généreux
    });

    // ===== NŒUDS =====
    const node = treeG.selectAll('g.node')
        .data(nodesList, d => d.id || (d.id = ++i));

    // Entrée des nouveaux nœuds
    const nodeEnter = node.enter()
        .append('g')
        .attr('class', 'node')
        .attr('transform', d => `translate(${source.x0},${source.y0})`)
        .style('cursor', 'pointer')
        .on('click', click);

    // Cercles des nœuds - Plus gros et avec style
    nodeEnter.append('circle')
        .attr('r', 0)
        .attr('fill', d => d._children ? '#f59e0b' : (d.data.type === 'file' ? '#22c55e' : '#60a5fa'))
        .attr('stroke', d => d.data.type === 'file' ? '#16a34a' : '#2563eb')
        .attr('stroke-width', 3);

    // Icônes emoji
    nodeEnter.append('text')
        .attr('class', 'node-icon')
        .attr('text-anchor', 'middle')
        .attr('dy', 5)
        .attr('font-size', '20px')
        .text(d => getNodeIcon(d.data))
        .style('pointer-events', 'none');

    // Labels des nœuds - Sous les cercles
    nodeEnter.append('text')
        .attr('class', 'node-label')
        .attr('dy', 30)
        .attr('text-anchor', 'middle')
        .attr('font-size', '13px')
        .attr('font-weight', d => d.data.type === 'directory' ? 'bold' : 'normal')
        .text(d => truncateText(d.data.name, 20))
        .style('fill', '#1f2937')
        .style('pointer-events', 'none');

    // Badge pour nombre d'enfants
    nodeEnter.filter(d => d._children || d.children)
        .append('circle')
        .attr('class', 'badge')
        .attr('cx', 12)
        .attr('cy', -12)
        .attr('r', 10)
        .attr('fill', '#ef4444')
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);

    nodeEnter.filter(d => d._children || d.children)
        .append('text')
        .attr('class', 'badge-text')
        .attr('x', 12)
        .attr('y', -8)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('fill', '#fff')
        .text(d => (d._children || d.children).length)
        .style('pointer-events', 'none');

    // Mise à jour des nœuds existants
    const nodeUpdate = nodeEnter.merge(node);

    nodeUpdate.transition()
        .duration(duration)
        .attr('transform', d => `translate(${d.x},${d.y})`);

    nodeUpdate.select('circle')
        .attr('r', 12)
        .attr('fill', d => d._children ? '#f59e0b' : (d.data.type === 'file' ? '#22c55e' : '#60a5fa'));

    // Sortie des nœuds
    const nodeExit = node.exit()
        .transition()
        .duration(duration)
        .attr('transform', d => `translate(${source.x},${source.y})`)
        .remove();

    nodeExit.select('circle').attr('r', 0);
    nodeExit.select('text').style('fill-opacity', 0);

    // ===== LIENS =====
    const link = treeG.selectAll('path.link')
        .data(linksList, d => d.target.id);

    // Fonction pour créer les courbes
    const linkPath = d3.linkVertical()
        .x(d => d.x)
        .y(d => d.y);

    const linkEnter = link.enter()
        .insert('path', 'g')
        .attr('class', 'link')
        .attr('d', d => {
            const o = { x: source.x0, y: source.y0 };
            return linkPath({ source: o, target: o });
        })
        .attr('fill', 'none')
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 2);

    const linkUpdate = linkEnter.merge(link);

    linkUpdate.transition()
        .duration(duration)
        .attr('d', linkPath);

    link.exit()
        .transition()
        .duration(duration)
        .attr('d', d => {
            const o = { x: source.x, y: source.y };
            return linkPath({ source: o, target: o });
        })
        .remove();

    // Mémoriser les positions
    nodesList.forEach(d => {
        d.x0 = d.x;
        d.y0 = d.y;
    });

    // Tooltip
    setupTreeTooltips(nodeUpdate);
}

/**
 * Gère le clic sur un nœud (collapse/expand)
 */
function click(event, d) {
    if (d.children) {
        d._children = d.children;
        d.children = null;
    } else {
        d.children = d._children;
        d._children = null;
    }
    update(d);
}

/**
 * Configure les tooltips sur les nœuds
 */
function setupTreeTooltips(nodes) {
    const tooltip = d3.select('#tooltip');

    nodes.on('mouseover', function (event, d) {
        tooltip
            .style('display', 'block')
            .style('left', (event.pageX + 15) + 'px')
            .style('top', (event.pageY - 10) + 'px')
            .html(createTooltipContent(d.data));

        d3.select(this).select('circle')
            .transition()
            .duration(200)
            .attr('r', 16)
            .attr('stroke-width', 4);
    })
        .on('mouseout', function () {
            tooltip.style('display', 'none');

            d3.select(this).select('circle')
                .transition()
                .duration(200)
                .attr('r', 12)
                .attr('stroke-width', 3);
        });
}

/**
 * Retourne l'icône appropriée pour un nœud
 */
function getNodeIcon(data) {
    if (data.type === 'directory') return '📁';

    const ext = data.extension;
    if (ext === 'pdf') return '📕';
    if (['jpg', 'png', 'gif', 'jpeg'].includes(ext)) return '🖼️';
    if (['js', 'py', 'html', 'css', 'json'].includes(ext)) return '💻';
    if (['zip', 'rar', 'tar', 'gz'].includes(ext)) return '📦';
    if (['mp3', 'wav', 'flac'].includes(ext)) return '🎵';
    if (['mp4', 'avi', 'mov'].includes(ext)) return '🎬';

    return '📄';
}

/**
 * Crée le contenu HTML du tooltip
 */
function createTooltipContent(data) {
    let html = `<div class="tooltip-header">${getNodeIcon(data)} ${data.name}</div>`;
    html += `<div class="tooltip-row"><span>Type:</span> <strong>${data.type === 'directory' ? 'Dossier' : 'Fichier'}</strong></div>`;

    if (data.size !== undefined) {
        html += `<div class="tooltip-row"><span>Taille:</span> <strong>${formatBytes(data.size)}</strong></div>`;
    }

    if (data.extension) {
        html += `<div class="tooltip-row"><span>Extension:</span> <strong>.${data.extension}</strong></div>`;
    }

    if (data.truncated) {
        html += `<div class="tooltip-info">ℹ️ ${data.message}</div>`;
    }

    html += `<div class="tooltip-path">${data.path}</div>`;

    return html;
}

/**
 * Tronque le texte à une longueur maximale
 */
function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
}

/**
 * Formate les octets en unités lisibles
 */
function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Initialiser au chargement
document.addEventListener('DOMContentLoaded', () => {
    initTreeLayout();
});
