import { useEffect, useMemo, useState } from "react";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { ResidentModal } from "./ResidentHome";
import {
  MONTH_LABELS,
  METERS,
  checkReadings,
  consumption,
  monthKey,
  monthLabel,
  readingsCost,
  type MeterReading,
} from "../data/meters";

const money = (value: number) => `${value.toLocaleString("ru-RU")} ₸`;

/** Показания счётчиков: ввод, история по месяцам и проверка расхода. */
export function MeterReadingsPage() {
  const { user, meterReadings, saveMeterReading } = useAppStore();
  const [readings, setReadings] = useState<MeterReading[]>(meterReadings);

  useEffect(() => {
    setReadings(meterReadings);
  }, [meterReadings]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ cold: "", hot: "", power: "" });
  const [month, setMonth] = useState(monthKey());
  const [warnings, setWarnings] = useState<{ level: string; text: string }[]>([]);
  const [saved, setSaved] = useState(false);

  const sorted = useMemo(
    () => [...readings].sort((a, b) => (a.month < b.month ? 1 : -1)),
    [readings],
  );
  const current = sorted[0];
  const previous = sorted[1];

  const openForm = () => {
    setForm({
      cold: current?.cold?.toString() ?? "",
      hot: current?.hot?.toString() ?? "",
      power: current?.power?.toString() ?? "",
    });
    setMonth(monthKey());
    setWarnings([]);
    setSaved(false);
    setOpen(true);
  };

  const submit = async () => {
    const values = {
      cold: form.cold ? Number(form.cold.replace(",", ".")) : null,
      hot: form.hot ? Number(form.hot.replace(",", ".")) : null,
      power: form.power ? Number(form.power.replace(",", ".")) : null,
    };
    const prevEntry = sorted.find((item) => item.month < month);
    const found = checkReadings(prevEntry, values);
    const errors = found.filter((item) => item.level === "error");
    if (errors.length > 0) {
      setWarnings(found);
      return;
    }
    await saveMeterReading({ month, ...values });
    const next: MeterReading[] = [
      { id: crypto.randomUUID(), month, ...values, created_at: new Date().toISOString() },
      ...readings.filter((item) => item.month !== month),
    ];
    setReadings(next);
    setWarnings(found);
    setOpen(false);
    setSaved(true);
  };

  const diff = {
    cold: consumption(previous?.cold ?? null, current?.cold ?? null),
    hot: consumption(previous?.hot ?? null, current?.hot ?? null),
    power: consumption(previous?.power ?? null, current?.power ?? null),
  };
  const cost = readingsCost(diff);
  const liveWarnings = current ? checkReadings(previous, current) : [];

  return (
    <div className="resident-simple">
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">КОММУНАЛЬНЫЕ УСЛУГИ</span>
          <h1>Показания счётчиков</h1>
          <p>Передавайте до 25 числа. Приложение само проверит расход.</p>
        </div>
        <button className="btn primary" onClick={openForm}>
          <Icon name="plus" /> Передать показания
        </button>
      </header>

      {saved && (
        <div className="meter-saved">
          <Icon name="check" size={16} /> Показания за {monthLabel(month)} сохранены
        </div>
      )}

      <section className="meter-cards">
        {METERS.map((meter) => {
          const value = current?.[meter.id];
          const spent = diff[meter.id];
          return (
            <article className="meter-card" key={meter.id}>
              <div className="meter-card-head">
                <span>
                  <Icon name="bolt" size={16} />
                </span>
                <b>{meter.label}</b>
              </div>
              <strong>
                {value === null || value === undefined ? "—" : `${value.toLocaleString("ru-RU")}`}
                <small> {meter.unit}</small>
              </strong>
              <div className="meter-card-foot">
                <span>
                  Расход: <b>{spent === null ? "—" : `${spent} ${meter.unit}`}</b>
                </span>
                <span>
                  К оплате:{" "}
                  <b>{spent === null ? "—" : money(Math.round(spent * meter.tariff))}</b>
                </span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Итого к оплате по счётчикам</h3>
            <p>
              {current ? `Период ${monthLabel(current.month)}` : "Показаний пока нет"} · вода, свет
            </p>
          </div>
          <b className="meter-total">{money(Math.round(cost))}</b>
        </div>
        {liveWarnings.length > 0 && (
          <div className="meter-warnings">
            {liveWarnings.map((warning, index) => (
              <div key={index} className={`meter-warning ${warning.level}`}>
                <Icon name="alert" size={15} />
                <span>{warning.text}</span>
              </div>
            ))}
          </div>
        )}
        {liveWarnings.length === 0 && current && (
          <div className="meter-warning ok">
            <Icon name="check" size={15} />
            <span>Расход в норме — всё выглядит обычно.</span>
          </div>
        )}
      </section>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>История по месяцам</h3>
            <p>Показания и расход за каждый год</p>
          </div>
        </div>
        {sorted.length === 0 && (
          <div className="resident-empty-block">
            <Icon name="file" size={22} />
            <b>История пуста</b>
            <span>Передайте первые показания — здесь появится таблица по месяцам.</span>
          </div>
        )}
        {sorted.length > 0 && (
          <div className="meter-history">
            <div className="meter-history-row head">
              <span>Месяц</span>
              <span>Холодная, м³</span>
              <span>Горячая, м³</span>
              <span>Свет, кВт·ч</span>
              <span>Сумма</span>
            </div>
            {sorted.map((item, index) => {
              const prev = sorted[index + 1];
              const itemDiff = {
                cold: consumption(prev?.cold ?? null, item.cold),
                hot: consumption(prev?.hot ?? null, item.hot),
                power: consumption(prev?.power ?? null, item.power),
              };
              const hasPrevious = Boolean(prev);
              return (
                <div className="meter-history-row" key={item.id}>
                  <b>{monthLabel(item.month)}</b>
                  <span>
                    {itemDiff.cold !== null ? (
                      <>
                        <b>{itemDiff.cold}</b>
                        <small> показ. {item.cold}</small>
                      </>
                    ) : (
                      item.cold ?? "—"
                    )}
                  </span>
                  <span>
                    {itemDiff.hot !== null ? (
                      <>
                        <b>{itemDiff.hot}</b>
                        <small> показ. {item.hot}</small>
                      </>
                    ) : (
                      item.hot ?? "—"
                    )}
                  </span>
                  <span>
                    {itemDiff.power !== null ? (
                      <>
                        <b>{itemDiff.power}</b>
                        <small> показ. {item.power}</small>
                      </>
                    ) : (
                      item.power ?? "—"
                    )}
                  </span>
                  <b>{hasPrevious ? money(Math.round(readingsCost(itemDiff))) : "—"}</b>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="resident-hint">
        Квартира {user?.apartment ?? "—"} · тарифы: вода 128 ₸/м³, горячая 489 ₸/м³, свет 24,9 ₸/кВт·ч
      </p>

      {open && (
        <ResidentModal
          title="Передать показания"
          submit="Сохранить"
          onClose={() => setOpen(false)}
          onSubmit={submit}
        >
          <label className="resident-field">
            Месяц
            <select value={month} onChange={(event) => setMonth(event.target.value)}>
              {Array.from({ length: 6 }, (_, index) => {
                const date = new Date();
                date.setMonth(date.getMonth() - index);
                const key = monthKey(date);
                return (
                  <option key={key} value={key}>
                    {MONTH_LABELS[date.getMonth()]} {date.getFullYear()}
                  </option>
                );
              })}
            </select>
          </label>
          <label className="resident-field">
            Холодная вода, м³
            <input
              inputMode="decimal"
              value={form.cold}
              onChange={(event) => setForm({ ...form, cold: event.target.value })}
              placeholder="Например, 12.5"
            />
          </label>
          <label className="resident-field">
            Горячая вода, м³
            <input
              inputMode="decimal"
              value={form.hot}
              onChange={(event) => setForm({ ...form, hot: event.target.value })}
              placeholder="Например, 8"
            />
          </label>
          <label className="resident-field">
            Электроэнергия, кВт·ч
            <input
              inputMode="decimal"
              value={form.power}
              onChange={(event) => setForm({ ...form, power: event.target.value })}
              placeholder="Например, 320"
            />
          </label>
          {warnings.length > 0 && (
            <div className="meter-warnings">
              {warnings.map((warning, index) => (
                <div key={index} className={`meter-warning ${warning.level}`}>
                  <Icon name={warning.level === "error" ? "alert" : "alert"} size={15} />
                  <span>{warning.text}</span>
                </div>
              ))}
            </div>
          )}
          <p className="resident-hint">
            Показания нельзя уменьшить: если цифры меньше прошлых — проверьте счётчик или обратитесь
            в УК.
          </p>
        </ResidentModal>
      )}
    </div>
  );
}
