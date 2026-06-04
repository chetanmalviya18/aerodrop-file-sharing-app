import { STORAGE_NODES } from "./storageNodes";

let nodeIndex = 0;

export const getNextNode = (replicationFactor = 2): string[] => {
  const numNodes = STORAGE_NODES.length;
  const actualReplication = Math.min(replicationFactor, numNodes);
  const selectedNodes: string[] = [];

  for (let i = 0; i < actualReplication; i++) {
    const index = (nodeIndex + i) % numNodes;
    selectedNodes.push(STORAGE_NODES[index]);
  }

  // Shift starting node index by 1 for the next call
  nodeIndex = (nodeIndex + 1) % numNodes;

  return selectedNodes;
};
