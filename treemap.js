/**
 * treemap.js - Visualisation 2: SUNBURST CHART (Diagramme Radial)
 * Version améliorée - Plus visuel et intuitif que le Treemap
 */

// Configuration du Sunburst
const sunburstConfig = {
    width: 900,
    height: 900,
    radius: 400
};

/**
 * Initialise et dessine le Sunburst
 */
function initTreemap() {
    // Charger les données JSON
    d3.json("tree.json").then(data => {
        drawSunburst(data);
    }).catch(error => {
        console.error("Erreur lors du chargement de tree.json:", error);
        document.getElementById('treemap-container').innerHTML =
            '<p class="error">❌ Erreur: Impossible de charger tree.json</p>';
    });
}

/**
 * Dessine le Sunburst Chart avec breadcrumb et statistiques
 */
function drawSunburst(data) {
    const container = document.getElementById('treemap-container');
    const width = sunburstConfig.width;
    const height = sunburstConfig.height;
    const radius = Math.min(width, height) / 2;

    // Créer le conteneur pour breadcrumb et stats
    const controlsDiv = d3.select('#treemap-container')
        .insert('div', ':first-child')
        .attr('class', 'sunburst-controls');

    // Breadcrumb de navigation
    const breadcrumb = controlsDiv.append('div')
        .attr('class', 'sunburst-breadcrumb')
        .html('<span class="breadcrumb-home">🏠 Racine</span>');

    // Statistiques en temps réel
    const stats = controlsDiv.append('div')
        .attr('class', 'sunburst-stats');

    stats.append('div')
        .attr('class', 'stat-item')
        .html('<span class="stat-label">Nœud actuel:</span> <span class="stat-value" id="current-node"></span>');

    stats.append('div')
        .attr('class', 'stat-item')
        .html('<span class="stat-label">Taille:</span> <span class="stat-value" id="current-size"></span>');

    stats.append('div')
        .attr('class', 'stat-item')
        .html('<span class="stat-label">Éléments:</span> <span class="stat-value" id="current-count"></span>');

    // Bouton de reset
    const resetBtn = controlsDiv.append('button')
        .attr('class', 'reset-btn')
        .html('↺ Réinitialiser')
        .on('click', () => zoomTo(root));


    // Créer le SVG
    const svg = d3.select('#treemap-container')
        .append('svg')
        .attr('width', '100%')
        .attr('height', height)
        .attr('viewBox', [0, 0, width, height])
        .style('font', '14px sans-serif');

    const g = svg.append('g')
        .attr('transform', `translate(${width / 2}, ${height / 2})`);

    // Créer la hiérarchie
    const root = d3.hierarchy(data)
        .sum(d => d.type === 'file' ? (d.size || 100) : 0)
        .sort((a, b) => b.value - a.value);

    // Créer la partition
    const partition = d3.partition()
        .size([2 * Math.PI, radius]);

    partition(root);

    // Échelle de couleurs
    const color = d3.scaleOrdinal()
        .domain(['directory', 'file', 'pdf', 'jpg', 'png', 'js', 'py', 'html', 'css'])
        .range(['#6366f1', '#22c55e', '#ef4444', '#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ec4899', '#06b6d4']);

    // Arc generator
    const arc = d3.arc()
        .startAngle(d => d.x0)
        .endAngle(d => d.x1)
        .padAngle(d => Math.min((d.x1 - d.x0) / 2, 0.005))
        .padRadius(radius / 2)
        .innerRadius(d => d.y0)
        .outerRadius(d => d.y1 - 1);

    // Variable pour suivre le nœud focalisé
    let focus = root;

    // Dessiner les arcs
    const path = g.selectAll('path')
        .data(root.descendants().filter(d => d.depth > 0))
        .join('path')
        .attr('fill', d => {
            if (d.data.type === 'file') {
                return getExtensionColor(d.data.extension);
            }
            return getDepthColor(d.depth);
        })
        .attr('fill-opacity', 0.85)
        .attr('stroke', '#fff')
        .attr('stroke-width', 2)
        .attr('d', arc)
        .style('cursor', 'pointer');

    // Ajouter les labels sur les arcs
    const text = g.selectAll('text')
        .data(root.descendants().filter(d => d.depth > 0 && (d.x1 - d.x0) > 0.05))
        .join('text')
        .attr('transform', d => {
            const x = (d.x0 + d.x1) / 2 * 180 / Math.PI;
            const y = (d.y0 + d.y1) / 2;
            return `rotate(${x - 90}) translate(${y},0) rotate(${x < 180 ? 0 : 180})`;
        })
        .attr('text-anchor', 'middle')
        .attr('dy', '0.35em')
        .attr('font-size', d => Math.min(12, (d.x1 - d.x0) * 50) + 'px')
        .attr('fill', '#fff')
        .attr('font-weight', 'bold')
        .style('text-shadow', '1px 1px 2px rgba(0,0,0,0.8)')
        .style('pointer-events', 'none')
        .text(d => truncateLabel(d.data.name, d));

    // Texte central
    const centralText = g.append('g')
        .attr('class', 'central-text');

    centralText.append('text')
        .attr('class', 'central-name')
        .attr('text-anchor', 'middle')
        .attr('dy', '-10')
        .attr('font-size', '24px')
        .attr('font-weight', 'bold')
        .attr('fill', '#1f2937')
        .text(data.name);

    centralText.append('text')
        .attr('class', 'central-info')
        .attr('text-anchor', 'middle')
        .attr('dy', '20')
        .attr('font-size', '16px')
        .attr('fill', '#6b7280')
        .text(data.type === 'directory' ? '📁 Dossier' : '📄 Fichier');

    // Tooltip
    const tooltip = d3.select('#tooltip');

    // Interactions
    path.on('mouseover', function (event, d) {
        // Highlight
        d3.select(this)
            .transition()
            .duration(200)
            .attr('fill-opacity', 1)
            .attr('stroke-width', 4);

        // Highlight du chemin vers la racine
        const ancestors = d.ancestors();
        path.attr('fill-opacity', node => ancestors.includes(node) ? 1 : 0.3);

        // Tooltip
        tooltip
            .style('display', 'block')
            .style('left', (event.pageX + 15) + 'px')
            .style('top', (event.pageY - 10) + 'px')
            .html(createSunburstTooltip(d.data, d));

        // Mettre à jour le texte central
        updateCentralText(d);
        // Mettre à jour les stats temporairement
        updateStats(d);
        updateBreadcrumb(d);
    })
        .on('mouseout', function () {
            path.transition()
                .duration(200)
                .attr('fill-opacity', 0.85)
                .attr('stroke-width', 2);

            tooltip.style('display', 'none');

            // Restaurer le texte central
            updateCentralText(focus);
            // Restaurer les stats du focus
            updateStats(focus);
            updateBreadcrumb(focus);
        })
        .on('click', function (event, d) {
            // Zoom sur le segment cliqué
            focus = d;
            zoomTo(d);
            updateStats(d);
            updateBreadcrumb(d);
        });

    /**
     * Zoom vers un nœud spécifique
     */
    function zoomTo(d) {
        const transition = g.transition()
            .duration(750)
            .tween('scale', () => {
                const xd = d3.interpolate(root.x0, d.x0);
                const yd = d3.interpolate(root.y0, d.y0);

                return t => {
                    root.x0 = xd(t);
                    root.y0 = yd(t);
                };
            });

        transition.selectAll('path')
            .attrTween('d', node => () => arc(node));

        updateCentralText(d);
        updateBreadcrumb(d);
        updateStats(d);
    }

    /**
     * Met à jour le breadcrumb de navigation
     */
    function updateBreadcrumb(d) {
        const ancestors = d.ancestors().reverse();
        const breadcrumbHtml = ancestors.map((node, i) => {
            const isLast = i === ancestors.length - 1;
            const icon = node.data.type === 'directory' ? '📁' : '📄';
            const className = isLast ? 'breadcrumb-current' : 'breadcrumb-item';
            return `<span class="${className}">${icon} ${node.data.name}</span>`;
        }).join(' › ');

        const breadcrumb = d3.select('.sunburst-breadcrumb');
        breadcrumb.html(breadcrumbHtml);
    }

    /**
     * Met à jour les statistiques
     */
    function updateStats(d) {
        document.getElementById('current-node').textContent = d.data.name;
        document.getElementById('current-size').textContent = formatBytesSunburst(d.value);

        // Compter les descendants
        const count = d.descendants().length - 1; // -1 pour exclure le nœud lui-même
        document.getElementById('current-count').textContent = count + ' éléments';
    }

    /**
     * Met à jour le texte central
     */
    function updateCentralText(d) {
        centralText.select('.central-name')
            .text(d.data.name);

        let info = d.data.type === 'directory' ? '📁 Dossier' : '📄 Fichier';
        if (d.data.size !== undefined) {
            info += ` • ${formatBytesSunburst(d.data.size)}`;
        }

        centralText.select('.central-info')
            .text(info);
    }

    // Ajouter une légende
    addSunburstLegend(svg, width, height);
}

/**
 * Ajoute une légende au Sunburst
 */
function addSunburstLegend(svg, width, height) {
    const legend = svg.append('g')
        .attr('class', 'legend')
        .attr('transform', `translate(20, ${height - 120})`);

    const items = [
        { color: '#6366f1', label: 'Dossiers (niveau 1)' },
        { color: '#8b5cf6', label: 'Dossiers (niveau 2)' },
        { color: '#22c55e', label: 'Fichiers (général)' },
        { color: '#ef4444', label: 'PDF' },
        { color: '#3b82f6', label: 'Images' }
    ];

    items.forEach((item, i) => {
        const g = legend.append('g')
            .attr('transform', `translate(0, ${i * 22})`);

        g.append('rect')
            .attr('width', 18)
            .attr('height', 18)
            .attr('fill', item.color)
            .attr('rx', 3);

        g.append('text')
            .attr('x', 25)
            .attr('y', 13)
            .attr('font-size', '12px')
            .attr('fill', '#374151')
            .text(item.label);
    });
}

/**
 * Crée le contenu du tooltip pour le Sunburst
 */
function createSunburstTooltip(data, d) {
    const icon = getNodeIconSunburst(data);
    let html = `<div class="tooltip-header">${icon} ${data.name}</div>`;
    html += `<div class="tooltip-row"><span>Type:</span> <strong>${data.type === 'directory' ? 'Dossier' : 'Fichier'}</strong></div>`;
    html += `<div class="tooltip-row"><span>Profondeur:</span> <strong>Niveau ${d.depth}</strong></div>`;

    if (data.size !== undefined) {
        html += `<div class="tooltip-row"><span>Taille:</span> <strong>${formatBytesSunburst(data.size)}</strong></div>`;
    }

    if (data.extension) {
        html += `<div class="tooltip-row"><span>Extension:</span> <strong>.${data.extension}</strong></div>`;
    }

    if (d.children || d._children) {
        const count = (d.children || d._children).length;
        html += `<div class="tooltip-row"><span>Enfants:</span> <strong>${count}</strong></div>`;
    }

    html += `<div class="tooltip-info">💡 Cliquez pour zoomer</div>`;

    return html;
}

/**
 * Retourne l'icône pour un type de fichier
 */
function getNodeIconSunburst(data) {
    if (data.type === 'directory') return '📁';

    const ext = data.extension;
    if (ext === 'pdf') return '📕';
    if (['jpg', 'png', 'gif', 'jpeg'].includes(ext)) return '🖼️';
    if (['js', 'py', 'html', 'css', 'json'].includes(ext)) return '💻';

    return '📄';
}

/**
 * Retourne la couleur selon l'extension
 */
function getExtensionColor(ext) {
    const colors = {
        'pdf': '#ef4444',
        'jpg': '#3b82f6', 'png': '#3b82f6', 'gif': '#3b82f6', 'jpeg': '#3b82f6',
        'js': '#f59e0b', 'py': '#10b981', 'html': '#ec4899', 'css': '#8b5cf6',
        'json': '#06b6d4', 'xml': '#14b8a6'
    };
    return colors[ext] || '#22c55e';
}

/**
 * Retourne la couleur selon la profondeur
 */
function getDepthColor(depth) {
    const colors = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'];
    return colors[Math.min(depth - 1, colors.length - 1)];
}

/**
 * Tronque un label selon l'espace disponible
 */
function truncateLabel(text, d) {
    const maxLength = Math.floor((d.x1 - d.x0) * 30);
    if (text.length <= maxLength) return text;
    return text.substring(0, Math.max(3, maxLength - 3)) + '...';
}

/**
 * Formate les octets
 */
function formatBytesSunburst(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Initialiser
document.addEventListener('DOMContentLoaded', () => {
    initTreemap();
});
