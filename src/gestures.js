export function bindBoardGestures(board, { cells, size, canStart, onTap, onSwap }) {
  const document = board.ownerDocument;
  const input = document.defaultView ?? document;
  const hasPointers = typeof input.PointerEvent === 'function';
  let gesture = null;

  function tileIndex(target) {
    const cell = target?.closest?.('.tile');
    const index = Number(cell?.dataset.index);
    return cell && !cell.disabled && cells[index] === cell ? index : null;
  }

  function neighbor(index, horizontal, direction) {
    if (!direction) return null;
    const coordinate = horizontal ? index % size : Math.floor(index / size);
    if (coordinate + direction < 0 || coordinate + direction >= size) return null;
    const neighbor = index + (horizontal ? direction : direction * size);
    return cells[neighbor].disabled ? null : neighbor;
  }

  function isActivePointer(event) {
    return gesture !== null && (!hasPointers || gesture.id === event.pointerId);
  }

  function offset(tile, x, y, prefix) {
    tile.style.setProperty(`--${prefix}-x`, `${x}px`);
    tile.style.setProperty(`--${prefix}-y`, `${y}px`);
  }

  function drawPreview(event) {
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    if (gesture.axis === null) {
      if (Math.max(Math.abs(x), Math.abs(y)) < 5) return;
      gesture.axis = Math.abs(x) >= Math.abs(y) ? 'x' : 'y';
      board.classList.add('is-dragging');
    }

    const horizontal = gesture.axis === 'x';
    const delta = horizontal ? x : y;
    const direction = Math.sign(delta);
    const stride = horizontal ? gesture.strideX : gesture.strideY;
    const target = neighbor(gesture.from, horizontal, direction);
    const displacement = target === null
      ? direction * Math.min(stride * .15, Math.abs(delta) * .23)
      : direction * Math.min(stride, Math.abs(delta));
    const dragX = horizontal ? displacement : 0;
    const dragY = horizontal ? 0 : displacement;

    if (gesture.to !== null && gesture.to !== target) cells[gesture.to].classList.remove('swipe-target');
    gesture.to = target;
    gesture.travel = Math.abs(delta);
    gesture.fraction = Math.abs(displacement) / stride;

    const source = cells[gesture.from];
    source.classList.remove('swipe-return');
    source.classList.add('swipe-source');
    offset(source, dragX, dragY, 'drag');
    if (target !== null) {
      const destination = cells[target];
      destination.classList.remove('swipe-return');
      destination.classList.add('swipe-target');
      offset(destination, -dragX, -dragY, 'counter');
      offset(destination, -dragX, -dragY, 'drag');
    }
  }

  function clear(rebound = false) {
    if (!gesture) return;
    const { from, to, id } = gesture;
    gesture = null;
    board.classList.remove('is-dragging');
    cells[from].classList.remove('swipe-source');
    if (rebound) cells[from].classList.add('swipe-return');
    if (to !== null) {
      cells[to].classList.remove('swipe-target');
      if (rebound) cells[to].classList.add('swipe-return');
    }
    if (hasPointers && board.hasPointerCapture?.(id)) {
      try {
        board.releasePointerCapture(id);
      } catch {
        // A browser can release the pointer before this handler runs.
      }
    }
  }

  function commit() {
    const { from, to, fraction } = gesture;
    clear();
    onSwap(from, to, fraction);
  }

  function start(event) {
    if (event.button !== 0 || event.isPrimary === false || !canStart()) return;
    const from = tileIndex(event.target);
    if (from === null) return;
    const strideX = cells[1].offsetLeft - cells[0].offsetLeft;
    const strideY = cells[size].offsetTop - cells[0].offsetTop;
    if (strideX < 1 || strideY < 1) return;

    if (gesture) clear();
    event.preventDefault();
    cells[from].focus({ preventScroll: true });
    gesture = {
      from, to: null, id: event.pointerId, x: event.clientX, y: event.clientY,
      strideX, strideY, axis: null, travel: 0, fraction: 0,
    };
    if (hasPointers) {
      try {
        board.setPointerCapture(event.pointerId);
      } catch {
        // Window listeners continue the gesture if native capture is unavailable.
      }
    }
  }

  function isOnDestination(event) {
    const underPointer = document.elementFromPoint?.(event.clientX, event.clientY) ?? event.target;
    return tileIndex(underPointer) === gesture.to;
  }

  function move(event) {
    if (!isActivePointer(event)) return;
    if ((!hasPointers || event.pointerType === 'mouse') && event.buttons === 0) {
      clear(gesture.axis !== null);
      return;
    }
    drawPreview(event);
    // Touch swaps commit on release, when Safari can start their sound.
    if ((!hasPointers || event.pointerType === 'mouse') && gesture.to !== null &&
        (gesture.fraction >= .56 || (gesture.travel >= 8 && isOnDestination(event)))) {
      commit();
    }
  }

  function stop(event) {
    if (!isActivePointer(event) || event.button !== 0) return;
    drawPreview(event);
    const { from, to, axis, fraction, travel } = gesture;
    if (to !== null && travel >= 7 && (fraction >= .19 || isOnDestination(event))) {
      commit();
    } else {
      clear(axis !== null);
      if (axis === null) onTap(from);
    }
  }

  for (const cell of cells) cell.draggable = false;
  board.addEventListener('dragstart', event => event.preventDefault());
  board.addEventListener('click', event => {
    if (event.detail || event.pointerType === 'touch' || event.pointerType === 'pen' || event.sourceCapabilities?.firesTouchEvents) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  board.addEventListener('animationend', event => {
    if (event.animationName === 'swipe-rebound') event.target.closest('.tile')?.classList.remove('swipe-return');
  });
  board.addEventListener(hasPointers ? 'pointerdown' : 'mousedown', start);
  input.addEventListener(hasPointers ? 'pointermove' : 'mousemove', move, true);
  input.addEventListener(hasPointers ? 'pointerup' : 'mouseup', stop, true);
  if (hasPointers) {
    input.addEventListener('pointercancel', event => {
      if (isActivePointer(event)) clear(gesture.axis !== null);
    }, true);
  }
  input.addEventListener('blur', () => clear(gesture?.axis != null));

  return { cancel: () => clear() };
}
