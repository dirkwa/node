// Flags: --expose-internals
'use strict';
const common = require('../common');
const assert = require('assert');
const net = require('net');
const { internalBinding } = require('internal/test/binding');
const { UV_EALREADY } = internalBinding('uv');
const tmpdir = require('../common/tmpdir');
tmpdir.refresh();

// Regression test: when readStart() returns UV_EALREADY (reading already
// in progress), tryReadStart should not destroy the socket.
//
// This can happen when socket types with no async connect phase (such as
// AF_CAN sockets opened via uv_pipe_open) emit 'connect' via nextTick,
// causing multiple readStart calls in the same microtask batch.
//
// Reproduce by monkey-patching readStart on a connected socket to return
// UV_EALREADY, then triggering _read. Before the fix, tryReadStart
// destroys the socket on any non-zero readStart return.

const pipePath = tmpdir.resolve('test.sock');

const server = net.createServer(common.mustCall((conn) => {
  // Keep connection alive until client closes
  conn.on('error', () => {});
}));

server.listen(pipePath, common.mustCall(() => {
  const socket = net.createConnection({ path: pipePath });

  socket.on('connect', common.mustCall(() => {
    // Monkey-patch readStart to return UV_EALREADY, simulating the
    // behavior seen with CAN sockets opened via uv_pipe_open().
    socket._handle.readStart = () => UV_EALREADY;
    socket._handle.reading = false;

    // Call _read directly to trigger tryReadStart with the mock.
    // Before the fix this destroys the socket with an EALREADY error.
    socket._read(16384);

    // Verify socket is still alive (not destroyed by tryReadStart)
    assert.ok(socket._handle, 'socket._handle should not be null');
    assert.ok(!socket.destroyed, 'socket should not be destroyed');

    socket.destroy();
  }));

  socket.on('error', common.mustNotCall(
    'socket should not error with EALREADY',
  ));

  socket.on('close', common.mustCall(() => {
    server.close();
  }));
}));
