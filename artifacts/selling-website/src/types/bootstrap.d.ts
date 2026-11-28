declare module 'bootstrap/js/dist/collapse' {
  export default class Collapse {
    static getInstance(element: Element): Collapse | null;
    hide(): void;
  }
}
