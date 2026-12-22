import { StartTaskHandler, TaskFinishedHandler, TaskFailedHandler } from './types';
import { ToolResult } from './tools/tool-result';
import { serializeNode } from './serialization/serialization';
import { getNodeInfo } from './tools/read/get-node-info';
import { getAllComponents } from './tools/read/get-all-components';
import { createRectangle } from './tools/create/create-rectangle';
import { safeToolProcessor } from './tools/safe-tool-processor';
import { GetNodeInfoParams, GetAllComponentsParams, CreateRectangleParams, MoveNodeParams, ResizeNodeParams, ScaleNodeParams, RenameNodeParams, CreatePageParams, CreateSectionParams, RotateNodeParams, SetEffectsParams, SetGradientFillParams, CombineAsVariantsParams, DeleteNodeParams, CloneNodeParams, CreateFrameParams, CreateTextParams, SetFillColorParams, SetStrokeColorParams, SetCornerRadiusParams, SetLayoutParams, CreateInstanceParams, AddComponentPropertyParams, EditComponentPropertyParams, DeleteComponentPropertyParams, SetInstancePropertiesParams, SetNodeComponentPropertyReferencesParams, CreateComponentParams, SetParentIdParams, GetPagesParams, CreateImageParams, AddPrototypeLinkParams } from '@shared/types';
import { emit, on } from '@create-figma-plugin/utilities';
import { getSelection } from 'tools/read/get-selection';
import { moveNode } from 'tools/update/move-node';
import { resizeNode } from 'tools/update/resize-node';
import { scaleNode } from 'tools/update/scale-node';
import { renameNode } from 'tools/update/rename-node';
import { createPage } from 'tools/create/create-page';
import { createSection } from 'tools/create/create-section';
import { rotateNode } from 'tools/update/rotate-node';
import { setEffects } from 'tools/update/set-effects';
import { setGradientFill } from 'tools/update/set-gradient-fill';
import { combineAsVariants } from 'tools/create/combine-as-variants';
import { deleteNode } from 'tools/delete/delete-node';
import { cloneNode } from 'tools/create/clone-node';
import { createFrame } from 'tools/create/create-frame';
import { createText } from 'tools/create/create-text';
import { setFillColor } from 'tools/update/set-fill-color';
import { setStrokeColor } from 'tools/update/set-stroke-color';
import { setCornerRadius } from 'tools/update/set-corner-radius';
import { setLayout } from 'tools/update/set-layout';
import { createInstance } from 'tools/create/create-instance';
import { addComponentProperty } from 'tools/create/add-component-property';
import { editComponentProperty } from 'tools/update/edit-component-property';
import { deleteComponentProperty } from 'tools/delete/delete-component-property';
import { setInstanceProperties } from 'tools/update/set-instance-properties';
import { setNodeComponentPropertyReferences } from 'tools/update/set-node-component-property-references';
import { createComponent } from 'tools/create/create-component';
import { setParentId } from 'tools/update/set-parent-id';
import { getPages } from 'tools/read/get-pages';
import { createImage } from 'tools/create/create-image';
import { addPrototypeLink } from 'tools/create/add-prototype-link';


import { EXTRA_HANDLERS } from 'tools/extra';

let pagesLoaded = false;

// Every tool by name. Batch runs through the same table.
const HANDLERS: Record<string, (a: any) => Promise<ToolResult>> = {
  'get-selection': () => getSelection(),
  'get-node-info': (a: any) => getNodeInfo(a),
  'get-all-components': (a: any) => getAllComponents(a),
  'get-pages': (a: any) => getPages(a),
  'create-rectangle': (a: any) => createRectangle(a),
  'move-node': (a: any) => moveNode(a),
  'resize-node': (a: any) => resizeNode(a),
  'combine-as-variants': (a: any) => combineAsVariants(a),
  'scale-node': (a: any) => scaleNode(a),
  'set-effects': (a: any) => setEffects(a),
  'set-gradient-fill': (a: any) => setGradientFill(a),
  'rotate-node': (a: any) => rotateNode(a),
  'create-section': (a: any) => createSection(a),
  'create-page': (a: any) => createPage(a),
  'rename-node': (a: any) => renameNode(a),
  'delete-node': (a: any) => deleteNode(a),
  'clone-node': (a: any) => cloneNode(a),
  'create-frame': (a: any) => createFrame(a),
  'create-text': (a: any) => createText(a),
  'create-instance': (a: any) => createInstance(a),
  'set-fill-color': (a: any) => setFillColor(a),
  'set-stroke-color': (a: any) => setStrokeColor(a),
  'set-corner-radius': (a: any) => setCornerRadius(a),
  'set-layout': (a: any) => setLayout(a),
  'add-component-property': (a: any) => addComponentProperty(a),
  'edit-component-property': (a: any) => editComponentProperty(a),
  'delete-component-property': (a: any) => deleteComponentProperty(a),
  'set-instance-properties': (a: any) => setInstanceProperties(a),
  'set-node-component-property-references': (a: any) => setNodeComponentPropertyReferences(a),
  'create-component': (a: any) => createComponent(a),
  'set-parent-id': (a: any) => setParentId(a),
  'create-image': (a: any) => createImage(a),
  'add-prototype-link': (a: any) => addPrototypeLink(a),
  ...EXTRA_HANDLERS,
  'clone-to': (a: any) => cloneNode(a),
  'batch': (a: any) => runBatch(a),
};

async function runCommand(command: string, args: any): Promise<ToolResult> {
  const h = HANDLERS[command];
  if (!h) return { isError: true, content: `Tool not found in this plugin build: ${command}. Reopen the plugin from Plugins > Development to load the latest build.` };
  return await safeToolProcessor<any>(h)(args);
}

// "$2.id" or "$0.children.1.id" in any string arg is replaced with that earlier result's value
function resolveRefs(v: any, results: ToolResult[]): any {
  if (typeof v === 'string') {
    const m = v.match(/^\$(\d+)((?:\.[\w-]+)*)$/);
    if (!m) return v;
    let cur: any = results[Number(m[1])]?.content;
    if (typeof cur === 'string') { try { cur = JSON.parse(cur); } catch (e) { } }
    for (const k of m[2].split('.').filter(Boolean)) cur = cur?.[k];
    if (cur === undefined) throw new Error(`Reference ${v} did not resolve`);
    return cur;
  }
  if (Array.isArray(v)) return v.map(x => resolveRefs(x, results));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveRefs(x, results)]));
  return v;
}

async function runBatch(a: any): Promise<ToolResult> {
  const results: ToolResult[] = [];
  for (let i = 0; i < a.operations.length; i++) {
    const op = a.operations[i];
    let r: ToolResult;
    if (op.command === 'batch') r = { isError: true, content: 'Nested batch is not allowed' };
    else { try { r = await runCommand(op.command, resolveRefs(op.args || {}, results)); } catch (e) { r = { isError: true, content: e instanceof Error ? e.message : String(e) }; } }
    results.push(r);
    if (r.isError && a.stopOnError !== false) return { isError: true, content: { failedAt: i, command: op.command, error: r.content, results } };
  }
  return { isError: false, content: { count: results.length, results } };
}

function main() {

  on<StartTaskHandler>('START_TASK', async function (task: StartTaskHandler) {
    try {
      console.log('start-task', task)

      if (!pagesLoaded) { await figma.loadAllPagesAsync(); pagesLoaded = true; }
      const result: ToolResult = await runCommand(task.command, task.args);

      if (result) {
        if (result.isError) {
          emit<TaskFailedHandler>('TASK_FAILED', {
            name: 'TASK_FAILED',
            taskId: task.taskId,
            content: result.content,
            isError: result.isError
          })
        }
        else {
          emit<TaskFinishedHandler>('TASK_FINISHED', {
            name: 'TASK_FINISHED',
            taskId: task.taskId,
            content: result.content,
            isError: result.isError
          })
        }
      }
    }
    catch (error) {
      console.error(error);
      emit<TaskFailedHandler>('TASK_FAILED', {
        name: 'TASK_FAILED',
        taskId: task.taskId,
        content: error instanceof Error ? error.message : JSON.stringify(error),
        isError: true
      })
    }
  })


  const sendFileInfo = () => emit('FILE_INFO', { fileName: figma.root.name, fileKey: (figma as any).fileKey ?? null, page: figma.currentPage.name });
  on('GET_FILE_INFO', sendFileInfo);
  figma.on('currentpagechange', sendFileInfo);
  on('NOTIFY', (msg: string) => figma.notify(msg, { timeout: 1500 }));

  const additionalData = `<div id='data' />`;
  const html = `${additionalData}${__html__}`;
  figma.showUI(`${html}`, { width: 400, height: 640, themeColors: true, title: 'Canvas Pilot' });

  // Puts a one-click Canvas Pilot button in the file's right panel. Saved in the file, so write it only once.
  try {
    if (!('open' in figma.root.getRelaunchData())) figma.root.setRelaunchData({ open: 'Connect this file to your agent' });
  } catch (error) {
    console.log('No relaunch button: this file is read-only', error);
  }
}

main();