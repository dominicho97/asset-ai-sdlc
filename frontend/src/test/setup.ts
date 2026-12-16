import "@testing-library/jest-dom/vitest";
// jsdom does not implement native dialog top-layer APIs.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
