# Using the canvas

**English** | [简体中文](../zh-CN/canvas.md) · [All docs](README.md)

Everything on the canvas is a node. A connection from one node to another means "use this as a reference".

## Nodes

| Node | Use it for |
|---|---|
| Text | Scripts, prompts, shot descriptions. An agent can write into it. |
| Image | Uploaded or generated images. Supports mask edits, multiple angles, cropping, splitting, upscaling and reading a prompt back from an image. |
| Video | Uploaded or generated video. You can redo one part of it. |
| Audio | Voice, music and sound effects. |
| Generation config | A reusable set of prompt, model and parameters. |
| Group | Keeps the nodes of a shot together. Has layouts and colours, and can be collapsed or locked. |
| Whiteboard | Draw, or mark up an image, then use the result as a reference. |
| Sticky note, Markdown, HTML, 3D panorama | Notes, documents, small pages and 360° images. |

## From script to film

1. Put the script in a text node.
2. Make the images that must stay the same across shots, such as a character or a product.
3. Make a group for each shot. Connect the shared images to the shot's first frame, write the prompt, and generate a few versions.
4. Connect the frame you like to a video node and generate the clip.
5. If part of a clip is wrong, use **Regenerate segment** to redo only those seconds. The rest of the video and its sound stay as they were.

The built-in example shows a finished project in this shape.

The canvas does not have a timeline editor yet. Assemble the final film in your editing software. See the [roadmap](../../ROADMAP.md).

## Mark up an image

Choose **Send to whiteboard** on an image, draw what should change, and save. Connect both the original and the whiteboard to a new image node, then describe the change in the prompt.

## Undo and history

- Ctrl/Cmd+Z undoes a step. Each change made by an agent is one step.
- **Version history** has automatic snapshots and any you name yourself. You can go back to any of them.
- Deleted canvases go to **Trash** for 30 days.

## Shortcuts

| Keys | Action |
|---|---|
| Mouse wheel | Zoom |
| Ctrl or Space + drag | Switch between selecting and moving the view |
| Drag on empty space | Select several nodes |
| Shift/Cmd + click | Add to the selection |
| Ctrl/Cmd + C, V | Copy, paste |
| Ctrl/Cmd + Z, Y | Undo, redo |
| Ctrl/Cmd + G | Group |
| Ctrl/Cmd + Shift + G | Ungroup |
| Ctrl/Cmd + F | Search nodes |
| Shift + L | View-only mode |
| Delete, Backspace | Delete the selection |

## Move a canvas to another computer

Export it from the canvas list. The ZIP contains the canvas and its files. On the other computer choose **Import canvas**.
