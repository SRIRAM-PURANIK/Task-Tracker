import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
const { app, connectDB } = await import('../server.js');

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/task-tracker-test';
  await connectDB();
  await mongoose.connection.dropDatabase().catch(() => {});
});

test.after(async () => {
  await mongoose.disconnect();
});

test('GET /health returns ok', async () => {
  const response = await request(app).get('/health');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('CRUD flow for tasks', async () => {
  const createResponse = await request(app).post('/api/tasks').send({
    title: 'Write project plan',
    description: 'Outline features',
    priority: 'high',
    status: 'pending',
  });

  assert.equal(createResponse.status, 201);
  const taskId = createResponse.body.data._id;

  const getResponse = await request(app).get(`/api/tasks/${taskId}`);
  assert.equal(getResponse.status, 200);

  const updateResponse = await request(app).put(`/api/tasks/${taskId}`).send({ status: 'completed' });
  assert.equal(updateResponse.status, 200);
  assert.equal(updateResponse.body.data.status, 'completed');

  const deleteResponse = await request(app).delete(`/api/tasks/${taskId}`);
  assert.equal(deleteResponse.status, 200);
});
