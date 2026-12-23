/**
 * Netlist & Union-Find (Disjoint-Set) Graph Engine
 * Handles electrical node merging, state isolation, and physical safety checks.
 */

export class UnionFind {
  constructor() {
    this.parent = new Map();
    this.rank = new Map();
  }

  makeSet(x) {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      this.rank.set(x, 0);
    }
  }

  find(x) {
    this.makeSet(x);
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root);
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent.get(curr);
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return ra;
    const rankA = this.rank.get(ra) || 0;
    const rankB = this.rank.get(rb) || 0;
    if (rankA < rankB) {
      this.parent.set(ra, rb);
      return rb;
    } else if (rankA > rankB) {
      this.parent.set(rb, ra);
      return ra;
    } else {
      this.parent.set(rb, ra);
      this.rank.set(ra, rankA + 1);
      return ra;
    }
  }
}

export function terminalKey(instanceId, terminalId) {
  return `${instanceId}.${terminalId}`;
}

export function parseTerminalKey(key) {
  const idx = key.indexOf('.');
  return {
    instanceId: key.slice(0, idx),
    terminalId: key.slice(idx + 1)
  };
}

/**
 * Clears all cached component outputs and transient state so ghost values never leak.
 */
export function resetSimulationState(components) {
  for (const comp of components) {
    comp.lastOutput = null;
  }
}

/**
 * Builds electrical nodes from components + wires using Union-Find.
 * Returns { uf, nodeMap, getNodeId(instanceId, terminalId), humanLabel(key) }
 */
export function buildNetlist(components, wires) {
  const uf = new UnionFind();
  const compMap = new Map();

  for (const comp of components) {
    compMap.set(comp.instanceId, comp);
    for (const term of comp.def.terminals) {
      uf.makeSet(terminalKey(comp.instanceId, term.id));
    }
  }

  for (const wire of wires) {
    const k1 = terminalKey(wire.from.instanceId, wire.from.terminalId);
    const k2 = terminalKey(wire.to.instanceId, wire.to.terminalId);
    if (compMap.has(wire.from.instanceId) && compMap.has(wire.to.instanceId)) {
      uf.union(k1, k2);
    }
  }

  // Assign deterministic integer node IDs
  const rootToId = new Map();
  let nextId = 0;
  for (const comp of components) {
    for (const term of comp.def.terminals) {
      const root = uf.find(terminalKey(comp.instanceId, term.id));
      if (!rootToId.has(root)) {
        rootToId.set(root, nextId++);
      }
    }
  }

  function getNodeId(instanceId, terminalId) {
    const root = uf.find(terminalKey(instanceId, terminalId));
    return rootToId.get(root);
  }

  function humanLabel(instanceId, terminalId) {
    const comp = compMap.get(instanceId);
    if (!comp) return `${instanceId}.${terminalId}`;
    const term = comp.def.terminals.find((t) => t.id === terminalId);
    return `${comp.label} (${term ? term.name : terminalId})`;
  }

  return { uf, compMap, rootToId, getNodeId, humanLabel };
}

/**
 * Safety & Physical Rule Checker:
 * Detects direct shorts across sources, ammeter across source, or unpowered state.
 */
export function runSafetyChecks(components, wires, netlist, powered) {
  const errors = [];
  const warnings = [];
  const { getNodeId } = netlist;

  // Build low-impedance adjacency (short_link & ammeter) for short-circuit detection
  const lowZ = new UnionFind();
  for (const comp of components) {
    for (const term of comp.def.terminals) {
      lowZ.makeSet(String(getNodeId(comp.instanceId, term.id)));
    }
  }
  for (const comp of components) {
    if (comp.typeId === 'short_link' || comp.typeId === 'ammeter') {
      const t0 = String(getNodeId(comp.instanceId, comp.def.terminals[0].id));
      const t1 = String(getNodeId(comp.instanceId, comp.def.terminals[1].id));
      lowZ.union(t0, t1);
    }
  }

  for (const comp of components) {
    if (comp.typeId === 'dc_supply' || comp.typeId === 'ac_function_gen') {
      const nPos = getNodeId(comp.instanceId, 'pos');
      const nNeg = getNodeId(comp.instanceId, 'neg');
      if (nPos === nNeg) {
        errors.push(`Short circuit: ${comp.label} (+) and (−) terminals are directly connected together.`);
      } else if (lowZ.find(String(nPos)) === lowZ.find(String(nNeg))) {
        errors.push(`Short circuit: ${comp.label} is shorted through an Ammeter or Shorting Link! Always place a load resistor in series.`);
      }
    }
  }

  // Check if any component has 0 wires connected when wires exist
  if (wires.length > 0) {
    const connectedComps = new Set();
    for (const w of wires) {
      connectedComps.add(w.from.instanceId);
      connectedComps.add(w.to.instanceId);
    }
    const wiredCount = connectedComps.size;
    if (wiredCount < components.length && components.length <= 6) {
      // Only warn lightly if some bench components are unused
      for (const comp of components) {
        if (!connectedComps.has(comp.instanceId) && comp.typeId !== 'ohmmeter' && comp.typeId !== 'short_link') {
          warnings.push(`${comp.label} has no wires connected.`);
        }
      }
    }
  }

  if (!powered) {
    warnings.push('Power supply is OFF. Switch ON the trainer power to energize the circuit.');
  }

  return {
    safe: errors.length === 0,
    errors,
    warnings
  };
}
