const chart = d3.select('#chart');
const bbox = chart.node().getBoundingClientRect();

let margin = { top: 20, right: 20, bottom: 20, left: 20 };
let width = bbox.width - margin.left - margin.right;
let height = bbox.height - margin.top - margin.bottom;
let selectedDot = null;
let hoveredDot = null;

const radius = 6;
const step = radius * 2;
const theta = Math.PI * (3 - Math.sqrt(5));
const numDots = 200;
const numDotsInput = document.getElementById('numDots');
const numDotsGenerate = document.getElementById('numDotsGenerate');
const neighborLines = [];
const data = (length) => Array.from({length}, (_, i) => {
  const r = step * Math.sqrt(i += 0.5), a = theta * i;
  const minDim = Math.min(width, height);
  return [
    minDim / 2 + r * Math.cos(a),
    minDim / 2 + r * Math.sin(a)
  ];
});

numDotsInput.value = numDots;

window.onresize = () => draw(data(numDots));

draw(data(numDots));

numDotsInput.addEventListener('input', () => {
  const numDots = parseInt(numDotsInput.value);
  draw(data(numDots));
});

numDotsGenerate.addEventListener('click', () => {
  const numDots = parseInt(numDotsInput.value);
  draw(data(numDots));
});

function updateDimensions() {
  const bbox = chart.node().getBoundingClientRect();
  width = bbox.width - margin.left - margin.right;
  height = bbox.height - margin.top - margin.bottom;
}

function findRouteToSelectedDot(startIndex, endIndex, delaunay, data, svg, x, y) {
  const paths = [];
  const maxDepth = 18;
  const maxPaths = 200;
  // [currentNode, pathSoFar]
  const queue = [[startIndex, [startIndex]]];

  while (queue.length > 0) {
    if (hoveredDot !== startIndex) return;

    const [currentIndex, path] = queue.shift();
    const seenInPath = new Set(path);

    if (currentIndex === endIndex) {
      paths.push(path);

      if (paths.length >= maxPaths) break;

      continue;
    }
    
    if (path.length >= maxDepth) continue;

    for (const neighbor of delaunay.neighbors(currentIndex)) {
      if (seenInPath.has(neighbor)) continue; // keep path simple (no cycles)

      queue.push([neighbor, [...path, neighbor]]);
    }
  }

  const { dist, path } = paths.reduce((a, path) => {
    let currentDistance = getPathDistance(path, data, x, y);

    if (currentDistance < a.dist) {
      a.dist = currentDistance;

      a.path = path;
    }

    return a;

  }, { dist: Infinity, path: [] });

  drawPath(path, data, svg, x, y, 'blue');
}

function getPathDistance(path, data, x, y) {
  let distance = 0;

  for (let i = 0; i < path.length - 1; i++) {
    distance += distanceBetweenPoints(data[path[i]], data[path[i + 1]], x, y);
  }

  return distance;
}


function distanceBetweenPoints(a, b, x, y) {
  const xDist = Math.pow(x(b[0]) - x(a[0]), 2);
  const yDist = Math.pow(y(b[1]) - y(a[1]), 2);

  return Math.sqrt(xDist + yDist);
}

function drawPath(path, data, svg, x, y, color = 'red') {
  for (let i = 0; i < path.length - 1; i++) {
    drawNeighborLine(path[i], path[i + 1], data, svg, x, y, color);
  }
}

function drawNeighborLine(index, neighbor, data, svg, x, y, strokeColor = 'red', strokeWidth = 2) {
  const line = svg.append('line')
    .attr('x1', x(data[index][0]))
    .attr('y1', y(data[index][1]))
    .attr('x2', x(data[neighbor][0]))
    .attr('y2', y(data[neighbor][1]))
    .attr('stroke', strokeColor)
    .attr('stroke-width', strokeWidth)
    .attr('pointer-events', 'none');

  neighborLines.push(line);
}

function draw(data) {
  chart.select('svg').remove();

  neighborLines.forEach(line => line.remove());

  neighborLines.length = 0;

  selectedDot = null;

  updateDimensions();
  
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);
  const diff = maxDim - minDim;
  const x = d3.scaleLinear()
    .domain(d3.extent(data, d => d[0]))
    .range([diff/2, minDim + diff/2]);
  const y = d3.scaleLinear()
    .domain(d3.extent(data, d => d[1]))
    .range([minDim, 0]);
  const delaunay = d3.Delaunay.from(data, d => x(d[0]), d => y(d[1]));
  const voronoi = delaunay.voronoi([0, 0, width, height]);
  const svg = chart.append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);
  const circles = svg.selectAll('circle')
    .data(data)
    .join('circle')
    .attr('class', (_, i) => `circle-${i}`)
    .attr('cx', d => x(d[0]))
    .attr('cy', d => y(d[1]))
    .attr('r', 0)
    .attr('fill', (d, i) => d3.interpolateRainbow(i / 360));
  const voronoiCell = svg.append('path')
    .attr('pointer-events', 'none');

  svg.append('path')
    .attr('d', delaunay.render())
    .attr('fill', 'none')
    .attr('stroke', 'white')
    .attr('stroke-width', 0.5)
    .attr('stroke-opacity', 0.5)
    .attr('pointer-events', 'none');

  svg.append('path')
    .attr('d', voronoi.render())
    .attr('fill', 'none')
    .attr('stroke', 'hotpink')
    .attr('stroke-width', 1)
    .attr('stroke-opacity', 0.5)
    .attr('pointer-events', 'none');

  const eventTarget = svg.append('rect')
    .attr('width', width)
    .attr('height', height)
    .attr('fill', 'transparent')
    .style('pointer-events', 'all')
    .style('cursor', 'crosshair');

  circles.transition()
    .delay((d, i) => (i / 360) * 2000)
    .duration(300)
    .attr('r', radius * 2)
    .transition()
    .duration(2000)
    .attr('r', radius)

  eventTarget.on('mousemove', event => {
    const index = delaunay.find(...d3.pointer(event));
    const voronoiCellPolygon = voronoi.renderCell(index);
    const neighbors = Array.from(delaunay.neighbors(index));

    circles.classed('highlighted', (_, i) => i === index);
    
    voronoiCell.attr('d', voronoiCellPolygon)
      .attr('fill', d3.interpolateRainbow(index / 360))
      .attr('fill-opacity', 0.4)

    if (hoveredDot !== index) {
      hoveredDot = index;

      for (const line of neighborLines) {
        line.remove();
      }

      neighborLines.length = 0;
    }

    if (selectedDot !== null) {
      findRouteToSelectedDot(index, selectedDot, delaunay, data, svg, x, y);
    } else {
      // for (const line of neighborLines) {
      //   line.remove();
      // }

      // neighborLines.length = 0;

      // for (const neighbor of neighbors) {
      //   const line = svg.append('line')
      //     .attr('x1', x(data[index][0]))
      //     .attr('y1', y(data[index][1]))
      //     .attr('x2', x(data[neighbor][0]))
      //     .attr('y2', y(data[neighbor][1]))
      //     .attr('stroke', 'red')
      //     .attr('stroke-width', 2)
      //     .attr('pointer-events', 'none');
      //   neighborLines.push(line);
      // }
    }
  });
  
  eventTarget.on('mouseleave', () => {
    circles.classed('highlighted', false);
    circles.classed('neighbor', false);
    for (const line of neighborLines) {
      line.remove();
    }
    neighborLines.length = 0;
    voronoiCell.attr('d', null);
  });

  eventTarget.on('click', event => {
    const index = delaunay.find(...d3.pointer(event));
    if (selectedDot === index) {
      selectedDot = null;
      circles.classed('selected', false);
    } else {
      selectedDot = index;
      circles.classed('selected', (_, i) => i === index);
    }
  });
}

