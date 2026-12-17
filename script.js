const svg = document.getElementById("network-svg");
const infoTitle = document.getElementById("info-title");
const infoDesc = document.getElementById("info-desc");
const statusMsg = document.getElementById("status-msg");
const statCables = document.getElementById("stat-cables");
const statNodes = document.getElementById("stat-nodes");
const statHealth = document.getElementById("stat-health");
const TOPOLOGY_INFO = {
  star: {
    title: "Star Topology",
    desc: "All devices connect to a central hub. Easy to manage, and cutting one device's cable won't break the rest—but if the hub crashes, the whole network goes down."
  },
  bus: {
    title: "Bus Topology",
    desc: "All devices share a single backbone cable. Cheap to build, but cutting the backbone splits the network in two."
  },
  ring: {
    title: "Ring Topology",
    desc: "Devices connect in a circle. Packets can travel either way—so cutting one cable still leaves a backup path, unless two cables break."
  },
  mesh: {
    title: "Mesh Topology",
    desc: "Every device connects to every other device. High cable cost, but extremely reliable because data always finds another route."
  }
};
let currentTopology = "star";
let currentTool = "send";
let nodes = [];
let links = [];
let selectedNodeId = null;
let draggingNode = null;
function buildTopology(type) {
  currentTopology = type;
  selectedNodeId = null;
  draggingNode = null;
  if (type === "star") {
    nodes = [
      { id: "HUB", x: 350, y: 240, hub: true, crashed: false },
      { id: "PC1", x: 350, y: 80, crashed: false },
      { id: "PC2", x: 520, y: 185, crashed: false },
      { id: "PC3", x: 465, y: 380, crashed: false },
      { id: "PC4", x: 235, y: 380, crashed: false },
      { id: "PC5", x: 180, y: 185, crashed: false }
    ];
    links = [
      { id: "l1", from: "HUB", to: "PC1", cut: false },
      { id: "l2", from: "HUB", to: "PC2", cut: false },
      { id: "l3", from: "HUB", to: "PC3", cut: false },
      { id: "l4", from: "HUB", to: "PC4", cut: false },
      { id: "l5", from: "HUB", to: "PC5", cut: false }
    ];
  } else if (type === "bus") {
    nodes = [
      { id: "B1", x: 110, y: 240, hub: true, crashed: false },
      { id: "B2", x: 230, y: 240, hub: true, crashed: false },
      { id: "B3", x: 350, y: 240, hub: true, crashed: false },
      { id: "B4", x: 470, y: 240, hub: true, crashed: false },
      { id: "B5", x: 590, y: 240, hub: true, crashed: false },
      { id: "PC1", x: 110, y: 120, crashed: false },
      { id: "PC2", x: 230, y: 360, crashed: false },
      { id: "PC3", x: 350, y: 120, crashed: false },
      { id: "PC4", x: 470, y: 360, crashed: false },
      { id: "PC5", x: 590, y: 120, crashed: false }
    ];
    links = [
      { id: "bb1", from: "B1", to: "B2", cut: false },
      { id: "bb2", from: "B2", to: "B3", cut: false },
      { id: "bb3", from: "B3", to: "B4", cut: false },
      { id: "bb4", from: "B4", to: "B5", cut: false },
      { id: "d1", from: "B1", to: "PC1", cut: false },
      { id: "d2", from: "B2", to: "PC2", cut: false },
      { id: "d3", from: "B3", to: "PC3", cut: false },
      { id: "d4", from: "B4", to: "PC4", cut: false },
      { id: "d5", from: "B5", to: "PC5", cut: false }
    ];
  } else if (type === "ring") {
    const cx = 350, cy = 240, r = 155;
    const count = 6;
    nodes = [];
    links = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      nodes.push({
        id: `PC${i + 1}`,
        x: Math.round(cx + r * Math.cos(angle)),
        y: Math.round(cy + r * Math.sin(angle)),
        crashed: false
      });
    }
    for (let i = 0; i < count; i++) {
      links.push({
        id: `r${i}`,
        from: nodes[i].id,
        to: nodes[(i + 1) % count].id,
        cut: false
      });
    }
  } else if (type === "mesh") {
    const cx = 350, cy = 240, r = 160;
    const count = 5;
    nodes = [];
    links = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      nodes.push({
        id: `PC${i + 1}`,
        x: Math.round(cx + r * Math.cos(angle)),
        y: Math.round(cy + r * Math.sin(angle)),
        crashed: false
      });
    }
    let idx = 0;
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        links.push({
          id: `m${idx++}`,
          from: nodes[i].id,
          to: nodes[j].id,
          cut: false
        });
      }
    }
  }
  infoTitle.textContent = TOPOLOGY_INFO[type].title;
  infoDesc.textContent = TOPOLOGY_INFO[type].desc;
  setStatus(`Loaded ${TOPOLOGY_INFO[type].title}. Try sending a packet or cutting a cable!`);
  render();
}
function getNode(id) {
  return nodes.find((n) => n.id === id);
}
function setStatus(msg) {
  statusMsg.textContent = msg;
}
function findPath(startId, endId) {
  const startNode = getNode(startId);
  const endNode = getNode(endId);
  if (!startNode || !endNode || startNode.crashed || endNode.crashed) return null;
  const queue = [[startId]];
  const visited = new Set([startId]);
  while (queue.length > 0) {
    const path = queue.shift();
    const last = path[path.length - 1];
    if (last === endId) return path;
    for (const link of links) {
      if (link.cut) continue;
      let neighbor = null;
      if (link.from === last) neighbor = link.to;
      if (link.to === last) neighbor = link.from;

      if (neighbor && !visited.has(neighbor) && !getNode(neighbor).crashed) {
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }
  return null;
}
function animatePacket(path) {
  const packet = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  packet.setAttribute("r", "8");
  packet.setAttribute("class", "packet");
  svg.appendChild(packet);
  let step = 0;
  function moveSegment() {
    if (step >= path.length - 1) {
      setTimeout(() => packet.remove(), 250);
      return;
    }
    const from = getNode(path[step]);
    const to = getNode(path[step + 1]);
    const duration = 420;
    const startTime = performance.now();
    function frame(now) {
      const t = Math.min((now - startTime) / duration, 1);
      packet.setAttribute("cx", from.x + (to.x - from.x) * t);
      packet.setAttribute("cy", from.y + (to.y - from.y) * t);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        step++;
        moveSegment();
      }
    }
    requestAnimationFrame(frame);
  }
  moveSegment();
}
function updateStats() {
  const activeCables = links.filter((l) => !l.cut).length;
  const workingNodes = nodes.filter((n) => !n.crashed).length;
  const cableRatio = links.length ? activeCables / links.length : 1;
  const nodeRatio = nodes.length ? workingNodes / nodes.length : 1;
  const health = Math.round(((cableRatio + nodeRatio) / 2) * 100);
  statCables.textContent = `${activeCables} / ${links.length}`;
  statNodes.textContent = `${workingNodes} / ${nodes.length}`;
  statHealth.textContent = `${health}%`;
}
function render() {
  svg.innerHTML = "";
  links.forEach((link) => {
    const a = getNode(link.from);
    const b = getNode(link.to);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", a.x);
    line.setAttribute("y1", a.y);
    line.setAttribute("x2", b.x);
    line.setAttribute("y2", b.y);
    line.setAttribute("class", `link${link.cut ? " cut" : ""}`);
    line.addEventListener("click", () => {
      if (currentTool === "cut") {
        link.cut = !link.cut;
        setStatus(link.cut ? `Cut cable between ${link.from} and ${link.to}.` : `Repaired cable between ${link.from} and ${link.to}.`);
        render();
      }
    });
    svg.appendChild(line);
  });
  nodes.forEach((node) => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "node-group");
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", node.x);
    circle.setAttribute("cy", node.y);
    circle.setAttribute("r", node.hub ? "24" : "22");
    let cls = "node-circle";
    if (node.hub) cls += " hub";
    if (node.id === selectedNodeId) cls += " selected";
    if (node.crashed) cls += " crashed";
    circle.setAttribute("class", cls);
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", node.x);
    label.setAttribute("y", node.y);
    label.setAttribute("class", "node-label");
    label.textContent = node.crashed ? "OFF" : node.id;
    g.addEventListener("mousedown", (e) => {
      if (currentTool === "drag") {
        draggingNode = node;
        e.preventDefault();
      }
    });
    g.addEventListener("click", () => {
      if (currentTool === "crash") {
        node.crashed = !node.crashed;
        setStatus(node.crashed ? `${node.id} crashed!` : `${node.id} is back online.`);
        render();
      } else if (currentTool === "send") {
        if (node.crashed) {
          setStatus(`${node.id} is crashed and cannot send or receive data.`);
          return;
        }
        if (!selectedNodeId) {
          selectedNodeId = node.id;
          setStatus(`Selected ${node.id}. Now click a destination node.`);
          render();
        } else if (selectedNodeId === node.id) {
          selectedNodeId = null;
          setStatus("Selection cleared.");
          render();
        } else {
          const path = findPath(selectedNodeId, node.id);
          if (path) {
            setStatus(`Packet sent: ${path.join(" → ")}`);
            animatePacket(path);
          } else {
            setStatus(`Failed! No working path from ${selectedNodeId} to ${node.id}.`);
          }
          selectedNodeId = null;
          render();
        }
      }
    });
    g.appendChild(circle);
    g.appendChild(label);
    svg.appendChild(g);
  });
  updateStats();
}
svg.addEventListener("mousemove", (e) => {
  if (!draggingNode || currentTool !== "drag") return;
  const rect = svg.getBoundingClientRect();
  const scaleX = 700 / rect.width;
  const scaleY = 480 / rect.height;
  draggingNode.x = Math.max(30, Math.min(670, (e.clientX - rect.left) * scaleX));
  draggingNode.y = Math.max(30, Math.min(450, (e.clientY - rect.top) * scaleY));
  render();
});
window.addEventListener("mouseup", () => {
  draggingNode = null;
});
document.querySelectorAll("#topology-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#topology-buttons button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    buildTopology(btn.dataset.type);
  });
});
document.querySelectorAll("#tool-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#tool-buttons button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentTool = btn.dataset.tool;
    selectedNodeId = null;
    if (currentTool === "send") setStatus("Click a start node, then a destination node to send a packet.");
    if (currentTool === "cut") setStatus("Click any cable to cut or repair it.");
    if (currentTool === "crash") setStatus("Click any node to crash or restart it.");
    if (currentTool === "drag") setStatus("Drag any node around the canvas.");
    render();
  });
});
document.getElementById("reset-btn").addEventListener("click", () => {
  buildTopology(currentTopology);
});
buildTopology("star");