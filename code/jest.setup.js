// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom'

// Load environment variables from .env.local
import { config } from 'dotenv'
import path from 'path'

config({ path: path.resolve(__dirname, '.env.local') })

// Polyfill for Next.js server-side Web APIs needed for API route tests
// Next.js 15+ uses the built-in Node.js fetch APIs
// We need to ensure they're available in the Jest environment

// TextEncoder/TextDecoder polyfill
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util')
  global.TextEncoder = TextEncoder
  global.TextDecoder = TextDecoder
}

// MessageChannel/MessagePort polyfill
if (typeof global.MessageChannel === 'undefined') {
  const { MessageChannel, MessagePort } = require('worker_threads')
  global.MessageChannel = MessageChannel
  global.MessagePort = MessagePort
}

// Web Streams API polyfills
if (typeof global.ReadableStream === 'undefined') {
  const { ReadableStream, WritableStream, TransformStream } = require('stream/web')
  global.ReadableStream = ReadableStream
  global.WritableStream = WritableStream
  global.TransformStream = TransformStream
}

// Fetch API polyfills for API route tests
// Always polyfill from undici to ensure consistent behavior
const undici = require('undici')

if (typeof global.Request === 'undefined') {
  global.Request = undici.Request
  global.Response = undici.Response
  global.Headers = undici.Headers
  global.fetch = undici.fetch
}

// Always override FormData, File, and Blob with undici versions
// as jsdom's implementations may not match the web spec
// Use defineProperty to ensure they can't be overridden
Object.defineProperty(global, 'FormData', {
  value: undici.FormData,
  writable: true,
  configurable: true
})

Object.defineProperty(global, 'File', {
  value: undici.File,
  writable: true,
  configurable: true
})

Object.defineProperty(global, 'Blob', {
  value: undici.Blob,
  writable: true,
  configurable: true
})

// Mock problematic ES modules to avoid transformation issues

// Mock Clerk to avoid ES module issues
jest.mock('@clerk/nextjs/server', () => ({
  __esModule: true,
  auth: jest.fn(),
  currentUser: jest.fn(),
  clerkClient: jest.fn(),
}))

// Mock mongoose with complete Schema.Types support
const mockSchema = function(definition, options) {
  this.definition = definition
  this.options = options
  this.index = jest.fn()
  this.pre = jest.fn()
  this.post = jest.fn()
  this.virtual = jest.fn(() => ({ get: jest.fn(), set: jest.fn() }))
  this.methods = {}
  this.statics = {}
}

mockSchema.Types = {
  ObjectId: function() {},
  String: function() {},
  Number: function() {},
  Date: function() {},
  Boolean: function() {},
  Mixed: function() {},
}

jest.mock('mongoose', () => ({
  __esModule: true,
  default: {
    connection: { readyState: 0 },
    connect: jest.fn(),
    models: {},
    model: jest.fn(),
  },
  connect: jest.fn(),
  model: jest.fn(),
  Schema: mockSchema,
  models: {},
  connection: { readyState: 0 },
}))

jest.mock('mongodb', () => ({
  __esModule: true,
  MongoClient: jest.fn(),
  ObjectId: jest.fn(),
}))

jest.mock('bson', () => ({
  __esModule: true,
  ObjectId: jest.fn(),
  Binary: jest.fn(),
}))

// Mock groq-sdk to avoid browser environment error
jest.mock('groq-sdk', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn(),
      },
    },
  }))
})
