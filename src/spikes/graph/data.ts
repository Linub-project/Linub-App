export type DictionaryType = 'CONCEPT' | 'COMMAND' | 'FILE';
export type GraphNode = { id: number; topic: string; dictionaryType: DictionaryType };
export type GraphLink = { source: number; target: number };
export type GraphData = { nodes: GraphNode[]; links: GraphLink[] };

export const graphSizes = {
  small: [60, 90],
  medium: [250, 500],
  large: [1000, 2500],
} as const;

export type GraphSize = keyof typeof graphSizes;
export const dictionaryTypes = ['CONCEPT', 'COMMAND', 'FILE'] as const;

export function graphFixture(size: GraphSize): GraphData {
  const [nodeCount, linkCount] = graphSizes[size];
  const connectedCount = nodeCount - Math.ceil(nodeCount / 12);
  const nodes = Array.from({ length: nodeCount }, (_, index): GraphNode => ({
    id: index + 1,
    topic: index % 7 === 0
      ? '리눅스 파일 시스템과 셸 명령의 관계를 설명하는 긴 사전 항목 ' + (index + 1)
      : '사전 항목 ' + (index + 1),
    dictionaryType: dictionaryTypes[Math.floor(index / 4) % dictionaryTypes.length],
  }));
  const links: GraphLink[] = [];
  const pairs = new Set<number>();
  function add(a: number, b: number) {
    if (a === b) return;
    const source = Math.min(a, b);
    const target = Math.max(a, b);
    const key = source * nodeCount + target;
    if (pairs.has(key)) return;
    pairs.add(key);
    links.push({ source, target });
  }

  for (let id = 1; id < connectedCount; id++) add(id, id + 1);
  for (let a = 1; a <= 8; a++) {
    for (let b = a + 1; b <= 8 && links.length < linkCount; b++) add(a, b);
  }

  let seed = nodeCount;
  function nextId() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return 1 + Math.floor(seed / 4294967296 * connectedCount);
  }
  while (links.length < linkCount) add(nextId(), nextId());
  return { nodes, links };
}

export function cloneGraph(data: GraphData, type?: DictionaryType): GraphData {
  const nodes = data.nodes.filter(node => !type || node.dictionaryType === type);
  const ids = new Set(nodes.map(node => node.id));
  return {
    nodes: nodes.map(node => ({ ...node })),
    links: data.links.filter(link => ids.has(link.source) && ids.has(link.target))
      .map(link => ({ ...link })),
  };
}
