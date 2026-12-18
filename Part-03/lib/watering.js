// Общая логика для Telegram и локального деморежима.
export function updateWatering(plants, body, now = Date.now()) {
  const plant = plants.find(item => item.id === Number(body.id));
  if (!plant) throw Object.assign(new Error('Растение не найдено'), { status: 404 });
  if (body.expected !== undefined && body.expected !== plant.last)
    throw Object.assign(new Error('Расписание уже изменилось. Обновите грядки.'), { status: 409 });
  if (body.action === 'plant_undo') {
    if (body.expected !== plant.last || !Number.isFinite(plant.beforeWater))
      throw Object.assign(new Error('Эту отметку уже нельзя отменить'), { status: 409 });
    plant.last = plant.beforeWater;
    delete plant.beforeWater;
    plant.waterLog = (plant.waterLog || []).slice(1);
  } else {
    if (plant.waterLog?.[0] === plant.last && now - plant.last < 60000)
      throw Object.assign(new Error('Полив уже отмечен'), { status: 409 });
    plant.beforeWater = plant.last;
    plant.last = now;
    plant.waterLog = [now, ...(plant.waterLog || [])].slice(0, 7);
  }
  return plant;
}
