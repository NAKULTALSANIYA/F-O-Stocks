// High-fidelity in-memory datastore for resilient offline/sandbox execution and hybrid MongoDB support
class MemoryStore {
  constructor() {
    this.collections = {
      stocks: [],
      focontracts: [],
      optionsnapshots: [],
      corporateevents: [],
      announcements: [],
      news: [],
      alerts: [],
      notifications: [],
      datasynclogs: [],
    };
  }

  get(collectionName) {
    const key = collectionName.toLowerCase();
    if (!this.collections[key]) {
      this.collections[key] = [];
    }
    return this.collections[key];
  }

  find(collectionName, query = {}) {
    const items = this.get(collectionName);
    return items.filter(item => {
      for (const [key, value] of Object.entries(query)) {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          if (value.$in && !value.$in.includes(item[key])) return false;
          if (value.$nin && value.$nin.includes(item[key])) return false;
          if (value.$regex && !new RegExp(value.$regex, value.$options || 'i').test(item[key])) return false;
          if (value.$gte !== undefined && !(item[key] >= value.$gte)) return false;
          if (value.$lte !== undefined && !(item[key] <= value.$lte)) return false;
          if (value.$gt !== undefined && !(item[key] > value.$gt)) return false;
          if (value.$lt !== undefined && !(item[key] < value.$lt)) return false;
          if (value.$ne !== undefined && item[key] === value.$ne) return false;
        } else if (item[key] !== value) {
          return false;
        }
      }
      return true;
    });
  }

  findOne(collectionName, query = {}) {
    const results = this.find(collectionName, query);
    return results.length > 0 ? results[0] : null;
  }

  findById(collectionName, id) {
    const items = this.get(collectionName);
    return items.find(item => item._id === id || item.id === id) || null;
  }

  create(collectionName, data) {
    const items = this.get(collectionName);
    const id = data._id || 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const newItem = {
      _id: id,
      id: id,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    };
    items.push(newItem);
    return newItem;
  }

  insertMany(collectionName, dataArray) {
    return dataArray.map(item => this.create(collectionName, item));
  }

  updateOne(collectionName, query, update) {
    const item = this.findOne(collectionName, query);
    if (!item) return null;
    const updated = Object.assign(item, update, { updatedAt: new Date() });
    return updated;
  }

  findByIdAndUpdate(collectionName, id, update) {
    const item = this.findById(collectionName, id);
    if (!item) return null;
    return Object.assign(item, update, { updatedAt: new Date() });
  }

  findByIdAndDelete(collectionName, id) {
    const items = this.get(collectionName);
    const index = items.findIndex(item => item._id === id || item.id === id);
    if (index === -1) return null;
    const removed = items.splice(index, 1);
    return removed[0];
  }

  countDocuments(collectionName, query = {}) {
    return this.find(collectionName, query).length;
  }

  clear(collectionName) {
    const key = collectionName.toLowerCase();
    this.collections[key] = [];
  }

  set(collectionName, dataArray) {
    const key = collectionName.toLowerCase();
    this.collections[key] = Array.isArray(dataArray) ? [...dataArray] : [dataArray];
    return this.collections[key];
  }
}

const memoryStore = new MemoryStore();
module.exports = memoryStore;
