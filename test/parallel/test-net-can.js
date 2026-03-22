'use strict';
const common = require('../common');

if (!common.isLinux)
  common.skip('AF_CAN is Linux-only');

const net = require('net');
const assert = require('assert');
const { execSync } = require('child_process');

// Check if vcan0 interface is available
try {
  execSync('ip link show vcan0', { stdio: 'ignore' });
} catch {
  common.skip('vcan0 interface not available (run: sudo modprobe vcan && ' +
              'sudo ip link add vcan0 type vcan && sudo ip link set up vcan0)');
}

const CAN_EFF_FLAG = 0x80000000;
const CAN_EFF_MASK = 0x1FFFFFFF;
const CAN_FRAME_SIZE = 16;
const TEST_CAN_ID = 0x1CECAFFE;

// Test 1: Connect to vcan0 and receive loopback frame
{
  const socket = net.createConnection({ canDevice: 'vcan0' });

  socket.on('connect', common.mustCall(() => {
    // Write a CAN frame — vcan0 is loopback so we receive our own frames
    const frame = Buffer.alloc(CAN_FRAME_SIZE);
    frame.writeUInt32LE((CAN_EFF_FLAG | TEST_CAN_ID) >>> 0, 0);
    frame[4] = 8;  // DLC
    Buffer.from([0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88]).copy(
      frame, 8);
    socket.write(frame);
  }));

  let received = Buffer.alloc(0);
  const onData = common.mustCall((chunk) => {
    received = Buffer.concat([received, chunk]);

    if (received.length >= CAN_FRAME_SIZE) {
      const id = received.readUInt32LE(0) & CAN_EFF_MASK;
      const dlc = received[4];
      const data = received.subarray(8, 8 + dlc);

      assert.strictEqual(id, TEST_CAN_ID);
      assert.strictEqual(dlc, 8);
      assert.deepStrictEqual(
        data, Buffer.from([0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88]));

      socket.destroy();
    }
  });
  socket.on('data', onData);

  socket.on('close', common.mustCall());
}

// Test 2: Error on non-existent interface
{
  const socket = net.createConnection({ canDevice: 'nonexistent99' });
  socket.on('error', common.mustCall((err) => {
    assert(err);
  }));
}

// Test 3: Error on non-Linux (only runs if CAN is somehow not available)
if (process.platform !== 'linux') {
  assert.throws(() => {
    net.createConnection({ canDevice: 'can0' });
  }, { code: 'ERR_INVALID_ARG_VALUE' });
}
