/**
 * Node harness for search result conversion and navigation targets.
 * Run: npm run test:search-workspace --prefix product/frontend
 */

import type { Workspace } from '../types.ts';
import { convertBackendSearchResults } from './searchWorkspace.ts';
import { consumePendingSpaceSelection } from './deferredSpaceSelection.ts';

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(msg);
}

const workspace: Workspace = {
  id: 'ws_1',
  name: 'Test',
  library_nodes: {
    node_page_1: {
      id: 'node_page_1',
      kind: 'page',
      name: 'My Page',
      parent_id: 'node_folder_1',
      child_ids: [],
      target_project_id: 'proj_1',
    },
    node_folder_1: {
      id: 'node_folder_1',
      kind: 'folder',
      name: 'Folder',
      parent_id: null,
      child_ids: ['node_page_1'],
      target_project_id: null,
    },
  },
  projects: {
    proj_1: {
      id: 'proj_1',
      name: 'Project One',
      root_space_id: 'space_root',
      spaces: {
        space_root: {
          id: 'space_root',
          kind: 'PageSpace',
          x: 0,
          y: 0,
          z: 0,
          width: 100,
          height: 100,
          parent_space_id: null,
          child_space_ids: [],
          object_ids: [],
          asset_ids: [],
          scale_x: 1,
          scale_y: 1,
          reference_asset_id: null,
          reference_mode: 'fit',
        },
      },
      objects: {},
      assets: {},
    },
  },
};

const libraryRows = convertBackendSearchResults(
  [
    {
      id: 'node_node_page_1',
      kind: 'library_node',
      label: 'My Page',
      detail: 'Library page',
      library_node_id: 'node_page_1',
    },
  ],
  workspace
);
assert(libraryRows.length === 1, 'expected one library_node result');
assert(libraryRows[0].projectId === 'proj_1', 'library_node must backfill projectId');
assert(libraryRows[0].spaceId === 'space_root', 'library_node must backfill root spaceId');
assert(libraryRows[0].libraryNodeId === 'node_page_1', 'libraryNodeId preserved');

const projectRow = convertBackendSearchResults(
  [
    {
      id: 'proj_proj_1',
      kind: 'project',
      label: 'Project One',
      detail: 'Project',
      project_id: 'proj_1',
    },
  ],
  workspace
);
assert(projectRow[0].projectId === 'proj_1', 'project row keeps projectId');

const hydratedProject = workspace.projects.proj_1;
const pendingAfterNavigate = consumePendingSpaceSelection(hydratedProject, 'space_root');
assert(
  pendingAfterNavigate.pending === null && pendingAfterNavigate.selectedSpaceId === 'space_root',
  'pending space from search click applies after hydrate'
);

const deferUntilHydrate = consumePendingSpaceSelection(
  { ...hydratedProject, root_space_id: null, spaces: {} },
  'space_root'
);
assert(
  deferUntilHydrate.pending === 'space_root' && deferUntilHydrate.selectedSpaceId === null,
  'pending space defers until project body is hydrated'
);

console.log('searchWorkspace.test.ts: all assertions passed');