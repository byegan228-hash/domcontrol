-- DomControl: схема базы данных Neon PostgreSQL
-- Сгенерировано автоматически из рабочей базы (14 таблиц)



CREATE TABLE IF NOT EXISTS "users" (
  "id" text NOT NULL,
  "email" text NOT NULL,
  "password_hash" text NOT NULL,
  "salt" text NOT NULL,
  "first_name" text NOT NULL DEFAULT ''::text,
  "last_name" text NOT NULL DEFAULT ''::text,
  "phone" text DEFAULT ''::text,
  "role" text NOT NULL DEFAULT 'resident'::text,
  "complex_id" text,
  "apartment" text,
  "position" text DEFAULT ''::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "users_pkey" PRIMARY KEY (id),
  CONSTRAINT "users_email_key" UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS "requests" (
  "id" text NOT NULL,
  "number" text,
  "resident_id" text,
  "resident_name" text NOT NULL,
  "resident_phone" text DEFAULT ''::text,
  "complex_id" text,
  "apartment" text DEFAULT ''::text,
  "address" text DEFAULT ''::text,
  "category" text NOT NULL,
  "title" text NOT NULL,
  "description" text DEFAULT ''::text,
  "priority" text NOT NULL DEFAULT 'medium'::text,
  "status" text NOT NULL DEFAULT 'new'::text,
  "assignee_id" text,
  "assignee_name" text DEFAULT ''::text,
  "due_at" text DEFAULT ''::text,
  "photos" jsonb DEFAULT '[]'::jsonb,
  "comments" jsonb DEFAULT '[]'::jsonb,
  "history" jsonb DEFAULT '[]'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "requests_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "bills" (
  "id" text NOT NULL,
  "user_id" text,
  "complex_id" text,
  "apartment" text DEFAULT ''::text,
  "resident_name" text DEFAULT ''::text,
  "period" text NOT NULL,
  "period_key" text NOT NULL,
  "amount" numeric NOT NULL,
  "paid" boolean NOT NULL DEFAULT false,
  "paid_date" text,
  "method" text,
  "services" jsonb DEFAULT '[]'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "bills_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "payments" (
  "id" text NOT NULL,
  "user_id" text,
  "apartment" text DEFAULT ''::text,
  "resident" text DEFAULT ''::text,
  "complex_id" text,
  "type" text NOT NULL DEFAULT 'payment'::text,
  "amount" numeric NOT NULL,
  "date" text NOT NULL,
  "status" text NOT NULL DEFAULT 'paid'::text,
  "period" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "payments_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "meters" (
  "id" text NOT NULL,
  "user_id" text NOT NULL,
  "period" text NOT NULL,
  "cold" numeric,
  "hot" numeric,
  "power" numeric,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "meters_pkey" PRIMARY KEY (id),
  CONSTRAINT "meters_user_id_period_key" UNIQUE (user_id, period)
);

CREATE TABLE IF NOT EXISTS "notifications" (
  "id" text NOT NULL,
  "user_id" text,
  "title" text NOT NULL,
  "text" text DEFAULT ''::text,
  "kind" text DEFAULT 'info'::text,
  "read" boolean NOT NULL DEFAULT false,
  "target" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "notifications_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "feedback" (
  "id" text NOT NULL,
  "user_id" text,
  "author_name" text DEFAULT ''::text,
  "contact" text DEFAULT ''::text,
  "kind" text DEFAULT 'other'::text,
  "text" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "feedback_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "parking_spaces" (
  "id" text NOT NULL,
  "complex_id" text,
  "number" text NOT NULL,
  "apartment" text DEFAULT ''::text,
  "owner" text DEFAULT ''::text,
  "car" text DEFAULT ''::text,
  "status" text NOT NULL DEFAULT 'free'::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "parking_spaces_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "cleaning_tasks" (
  "id" text NOT NULL,
  "complex_id" text,
  "zone" text NOT NULL,
  "employee" text DEFAULT ''::text,
  "date" text DEFAULT ''::text,
  "time" text DEFAULT ''::text,
  "work" text DEFAULT ''::text,
  "status" text NOT NULL DEFAULT 'planned'::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "cleaning_tasks_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "announcements" (
  "id" text NOT NULL,
  "complex_id" text,
  "title" text NOT NULL,
  "text" text NOT NULL DEFAULT ''::text,
  "kind" text DEFAULT 'work'::text,
  "published" boolean NOT NULL DEFAULT true,
  "author_name" text DEFAULT ''::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "announcements_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "conversations" (
  "id" text NOT NULL,
  "complex_id" text,
  "resident_id" text,
  "title" text NOT NULL,
  "subtitle" text DEFAULT ''::text,
  "resident_title" text,
  "resident_subtitle" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  "is_general" boolean NOT NULL DEFAULT false,
  CONSTRAINT "conversations_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "messages" (
  "id" text NOT NULL,
  "conversation_id" text NOT NULL,
  "sender_id" text,
  "sender_name" text DEFAULT ''::text,
  "text" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "messages_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "role_permissions" (
  "role" text NOT NULL,
  "permission" text NOT NULL,
  "allowed" boolean NOT NULL DEFAULT false,
  CONSTRAINT "role_permissions_pkey" PRIMARY KEY (role, permission)
);

CREATE TABLE IF NOT EXISTS "app_meta" (
  "key" text NOT NULL,
  "value" text,
  CONSTRAINT "app_meta_pkey" PRIMARY KEY (key)
);



-- DomControl: демонстрационные данные базы Neon PostgreSQL
-- Сгенерировано автоматически из рабочей базы



INSERT INTO "users" ("id", "email", "password_hash", "salt", "first_name", "last_name", "phone", "role", "complex_id", "apartment", "position", "created_at") VALUES ('emp-1', 'technician@domcontrol.kz', '7d9c1199f5efb096a4da8e475be6ea9352837a1e5b7c072687dcffd297ae4c6ace66e877f538b1f9b4aece3a0470ab90fe160bb56e2b1744a75f17f5b26d17cf', '8808c3de669d8722eed23f0d428bf237', 'Данияр', 'Нуртаев', '+7 701 000 00 06', 'technician', 'comfort', NULL, 'Сантехник · Триумф Астаны', '2026-12-08T20:30:20.366Z');
INSERT INTO "users" ("id", "email", "password_hash", "salt", "first_name", "last_name", "phone", "role", "complex_id", "apartment", "position", "created_at") VALUES ('res-1', 'resident@domcontrol.kz', 'fbc60c516e9fe5d91cfd456faaf2b3f0db4de953e2903e6c35803b40dbb2f9d1d5b1a0b71198ee92baa7867f838219aaf409dfe0b58d1667b4e44990b5fed8da', 'ac0ef39dd6325c4142b0f678e63ca285', 'Айгерим', 'Садыкова', '+7 707 123 45 67', 'resident', 'comfort', '24-115', 'Житель · кв. 24-115', '2026-12-08T20:30:20.464Z');
INSERT INTO "users" ("id", "email", "password_hash", "salt", "first_name", "last_name", "phone", "role", "complex_id", "apartment", "position", "created_at") VALUES ('u-accountant', 'accountant@domcontrol.kz', '9a112d9e178332a8185347c6f7f355fa85fc3b8e896d2ffde8e64759a3d9e91c9c81cc232d54469714ec7abacfbe93b8f7399903f6caaae5329ffe6a5503bfe9', '7fa1afa7b64ecb351d8d032204f4c5b8', 'Мадина', 'Орлова', '+7 701 000 00 05', 'accountant', 'comfort', NULL, 'Бухгалтер', '2026-12-08T20:30:20.269Z');
INSERT INTO "users" ("id", "email", "password_hash", "salt", "first_name", "last_name", "phone", "role", "complex_id", "apartment", "position", "created_at") VALUES ('u-admin', 'admin@domcontrol.kz', '700afe158635fb46409b67a8bb655b51b865bd220453cb99a2ab0b9cbd6a37349009b4589f5f804d61e2e9730cdaa9d986ef1a856127f1af5bf534f73f4a2ca3', '853b15d0e8823be5a8cbd014e124a984', 'Евгений', 'Усик', '+7 701 000 00 01', 'superadmin', NULL, NULL, 'Администратор платформы', '2026-12-08T20:30:19.893Z');
INSERT INTO "users" ("id", "email", "password_hash", "salt", "first_name", "last_name", "phone", "role", "complex_id", "apartment", "position", "created_at") VALUES ('u-director', 'director@domcontrol.kz', '60b461932f9e6b531eed0d3c4c8fba4136dc1dea074dc2225c4ad895c1c7048cb156b12103294009196f330186d0beab528c01dcc5597e0ae372eaae72a20c5d', '31095582c59f106272560d38d79689ac', 'Айдана', 'Сеитова', '+7 701 000 00 02', 'director', NULL, NULL, 'Руководитель УК', '2026-12-08T20:30:19.958Z');
INSERT INTO "users" ("id", "email", "password_hash", "salt", "first_name", "last_name", "phone", "role", "complex_id", "apartment", "position", "created_at") VALUES ('u-dispatcher', 'dispatcher@domcontrol.kz', '4c7cdc9b59f0799f06b5a432efd04fb36568a9d31a54d5495fd4f621451dfee7f790c7a95dc5b7b790cddf55150d1e1fbec1a4b7096d8460a6664ba0d304b747', 'cd5677fd6e604b94eb0de1101c0ba74d', 'Алина', 'Касенова', '+7 701 000 00 04', 'dispatcher', 'comfort', NULL, 'Диспетчер', '2026-12-08T20:30:20.179Z');
INSERT INTO "users" ("id", "email", "password_hash", "salt", "first_name", "last_name", "phone", "role", "complex_id", "apartment", "position", "created_at") VALUES ('u-manager', 'manager@domcontrol.kz', '139b6373ca92fb378220c6d8c2d7cebe59b78c103a93ec2244004ff65787e13a8f7bf464f3c770f66d2d80537ae34b42b4e67138b0e7555b1ba5d4b93a3c54e3', '9d2b21a451042a9884df15ec3f2fd77f', 'Саян', 'Абдрахманов', '+7 701 000 00 03', 'manager', 'comfort', NULL, 'Управляющий ЖК «Триумф Астаны»', '2026-12-08T20:30:20.067Z');

INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-2478', NULL, 'u-4', 'Ерлан Омаров', '+7 777 510 23 81', 'city', '31', 'ул. Алматы, 8', 'Отопление', 'Низкая температура батарей', 'Батареи едва тёплые второй день.', 'medium', 'waitingMaterials', 'emp-3', 'Руслан Касымов', '14 фев, 12:00', '[]', '[]', '[{"id":"365d8772-2064-4e76-849b-14d1914198cb","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"f0583f04-950e-43f2-929b-f4785175caa1","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"135c5c28-6460-47f4-98ee-a93cc0b79cdc","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"7e95fe69-512f-4b58-a5bc-cb32b3fb8de2","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"a075797c-c6e3-4fa9-9d91-9b919c3b4af4","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"}]', '2026-12-08T20:30:20.581Z', '2026-12-09T06:00:08.760Z');
INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-2479', NULL, 'u-3', 'Дана Жумабаева', '+7 775 450 21 09', 'altyn', '107', 'пр. Туран, 46', 'Лифты', 'Посторонний шум при движении', 'Лифт издаёт сильный шум между 5 и 6 этажами.', 'high', 'assigned', NULL, 'ТОО «LiftPro»', 'Сегодня, 18:00', '["photo-3"]', '[]', '[]', '2026-12-08T20:30:20.578Z', '2026-12-08T20:30:20.578Z');
INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-2480', NULL, 'u-2', 'Марат Алимов', '+7 701 667 10 20', 'north', '52', 'ул. Сыганак, 12', 'Электрика', 'Не работает свет в коридоре', 'Освещение на этаже не включается.', 'high', 'inProgress', 'emp-2', 'Арман Ибраев', 'Сегодня, 16:00', '[]', '[]', '[{"id":"h2","date":"09:25","user":"Айдана Сеитова","action":"Назначен Арман Ибраев"}]', '2026-12-08T20:30:20.574Z', '2026-12-08T20:30:20.574Z');
INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-2481', NULL, 'res-1', 'Айгерим Садыкова', '+7 707 123 45 67', 'comfort', '24-115', 'пр. Кабанбай батыра, 11', 'Сантехника', 'Протечка под раковиной', 'При использовании воды под раковиной появилась протечка.', 'critical', 'closed', 'emp-1', 'Данияр Нуртаев', 'Сегодня, 12:00', '["photo-1","photo-2"]', '[]', '[{"id":"456b51e2-cb6c-4459-a184-20b453662af9","date":"Только что","user":"Данияр Нуртаев","action":"Статус изменён на «Закрыта»"},{"id":"790d97cc-1769-4379-a5d3-a590f93f03cb","date":"Только что","user":"Данияр Нуртаев","action":"Статус изменён на «Выполнена»"},{"id":"93313a18-c885-4ef0-83b3-484762574053","date":"Только что","user":"Данияр Нуртаев","action":"Статус изменён на «В работе»"},{"id":"bfc0d058-28d3-4930-a25c-b1c31dd25a66","date":"Только что","user":"Данияр Нуртаев","action":"Статус изменён на «Назначена»"},{"id":"ad635b32-256c-474f-9290-598f7bded467","date":"Только что","user":"Данияр Нуртаев","action":"Статус изменён на «Принята»"},{"id":"455a2b5b-90a7-4031-a194-971484f51c15","date":"Только что","user":"Данияр Нуртаев","action":"Начата переписка с жителем"},{"id":"0547b2e2-dde8-4121-a04d-b45010e228be","date":"Только что","user":"Данияр Нуртаев","action":"Добавлен комментарий"},{"id":"74ff3561-08ab-40b7-a106-69f0387e1c89","date":"Только что","user":"Данияр Нуртаев","action":"Начата переписка с жителем"},{"id":"h1","date":"09:42","user":"Айгерим Садыкова","action":"Заявка создана"}]', '2026-12-08T20:30:20.571Z', '2026-12-09T06:55:31.968Z');
INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-275602', 'DC-275602', 'res-1', 'Айгерим Садыкова', '+7 707 123 45 67', 'comfort', '24-115', 'пр. Кабанбай батыра, 11', 'Двери и домофон', 'уйцуйцу', 'цуйцу', 'medium', 'new', NULL, '', 'Сегодня', '[]', '[]', '[{"id":"3c5bab83-af2c-4693-ac6d-a2098f1eaeb8","date":"Только что","user":"Айгерим Садыкова","action":"Заявка создана"}]', '2026-12-09T07:44:35.609Z', '2026-12-09T07:44:35.609Z');
INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-774162', 'DC-774162', 'res-1', 'Айгерим Садыкова', '+7 707 123 45 67', 'comfort', '24-110', 'пр. Кабанбай батыра, 11', 'Сантехника', 'теет очень сильно кран', 'теет очень сильно кран', 'high', 'closed', 'emp-1', 'Данияр Нуртаев', 'Сегодня', '[]', '[]', '[{"id":"1ae09310-060e-4be3-afbc-15fc71d105d3","date":"Только что","user":"Данияр Нуртаев","action":"Начата переписка с жителем"},{"id":"a88c7087-567c-45d6-a377-926d1058f8a2","date":"Только что","user":"Саян Абдрахманов","action":"Статус изменён на «Закрыта»"},{"id":"9b75895f-f0be-4c8d-86de-5f5aa07421ba","date":"Только что","user":"Саян Абдрахманов","action":"Статус изменён на «Выполнена»"},{"id":"456ed770-debb-4f68-8886-9d21d6330aa5","date":"Только что","user":"Саян Абдрахманов","action":"Назначен исполнитель Данияр Нуртаев"},{"id":"4bc7e937-abb9-45f4-8ff5-725d09999bfd","date":"Только что","user":"Саян Абдрахманов","action":"Статус изменён на «В работе»"},{"id":"f9cf799b-be37-43ac-a727-96201ebbf894","date":"Только что","user":"Саян Абдрахманов","action":"Статус изменён на «Назначена»"},{"id":"fc6c19f6-f292-4c83-88ed-6394301cb1fb","date":"Только что","user":"Саян Абдрахманов","action":"Статус изменён на «Принята»"},{"id":"5ec87d82-6290-47a2-83d6-9b48f0dd463a","date":"Только что","user":"Айдана Сеитова","action":"Добавлен комментарий"},{"id":"67eed391-7d84-4c69-ae60-a24936014284","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"e587b966-e9d2-4489-b978-de4315969c81","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"b75aabe4-96dc-4454-ab03-4e38a4347405","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"b549e0a4-536c-44e1-8af0-f22d5d9329de","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"51d448a0-908c-47b2-afdd-7445d7d603ad","date":"Только что","user":"Айдана Сеитова","action":"Начата переписка с жителем"},{"id":"038a93f8-fa06-4bab-b340-3c238f62fdd5","date":"Только что","user":"Айгерим Садыкова","action":"Заявка создана"}]', '2026-12-09T06:29:34.171Z', '2026-12-09T06:54:45.174Z');
INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-775587', 'DC-775587', 'u-dispatcher', 'Алина Касенова', '+7 701 000 00 04', 'comfort', '12-48', 'пр. Кабанбай батыра, 11', 'Сантехника', 'Замена смесителя в ванной', 'Смеситель подтекает, нужна замена.', 'medium', 'inProgress', 'emp-1', 'Данияр Нуртаев', 'Сегодня, 18:00', '[]', '[]', '[{"id":"ddc04605-c568-4691-b834-447394d23e8d","date":"Только что","user":"Алина","action":"Заявка создана"}]', '2026-12-13T22:09:35.593Z', '2026-12-13T22:09:35.695Z');
INSERT INTO "requests" ("id", "number", "resident_id", "resident_name", "resident_phone", "complex_id", "apartment", "address", "category", "title", "description", "priority", "status", "assignee_id", "assignee_name", "due_at", "photos", "comments", "history", "created_at", "updated_at") VALUES ('DC-775786', 'DC-775786', 'u-dispatcher', 'Алина Касенова', '+7 701 000 00 04', 'comfort', '18-96', 'пр. Кабанбай батыра, 11', 'Сантехника', 'Установка фильтра очистки', 'Фильтр заказан, ждём поставку.', 'high', 'waitingMaterials', 'emp-1', 'Данияр Нуртаев', 'Сегодня, 18:00', '[]', '[]', '[{"id":"a8f7edf5-54c7-4ba8-a3aa-b176d83e00a7","date":"Только что","user":"Алина","action":"Заявка создана"}]', '2026-12-13T22:09:35.792Z', '2026-12-13T22:09:35.894Z');

INSERT INTO "bills" ("id", "user_id", "complex_id", "apartment", "resident_name", "period", "period_key", "amount", "paid", "paid_date", "method", "services", "created_at") VALUES ('СЧ-24-115-2026-10', 'res-1', 'comfort', '24-115', 'Айгерим Садыкова', 'Октябрь 2026', '2026-10', '42170', TRUE, '10.10.2026', 'Банковская карта', '[{"id":"maintenance","hint":"Уборка, охрана, текущий ремонт дома","name":"Содержание и ремонт","amount":14340},{"id":"heating","hint":"Тепло в квартире и подъезде","name":"Отопление","amount":11390},{"id":"cold","hint":"По счётчику или нормативу","name":"Холодная вода","amount":5480},{"id":"hot","hint":"Подогрев и подача воды","name":"Горячая вода","amount":4220},{"id":"power","hint":"Свет в квартире и на ОДН","name":"Электроэнергия","amount":4220},{"id":"garbage","hint":"Твёрдые коммунальные отходы","name":"Вывоз мусора","amount":2520}]', '2026-12-08T20:30:20.568Z');
INSERT INTO "bills" ("id", "user_id", "complex_id", "apartment", "resident_name", "period", "period_key", "amount", "paid", "paid_date", "method", "services", "created_at") VALUES ('СЧ-24-115-2026-11', 'res-1', 'comfort', '24-115', 'Айгерим Садыкова', 'Ноябрь 2026', '2026-11', '42410', TRUE, '10.11.2026', 'Банковская карта', '[{"id":"maintenance","hint":"Уборка, охрана, текущий ремонт дома","name":"Содержание и ремонт","amount":14420},{"id":"heating","hint":"Тепло в квартире и подъезде","name":"Отопление","amount":11450},{"id":"cold","hint":"По счётчику или нормативу","name":"Холодная вода","amount":5510},{"id":"hot","hint":"Подогрев и подача воды","name":"Горячая вода","amount":4240},{"id":"power","hint":"Свет в квартире и на ОДН","name":"Электроэнергия","amount":4240},{"id":"garbage","hint":"Твёрдые коммунальные отходы","name":"Вывоз мусора","amount":2550}]', '2026-12-08T20:30:20.564Z');
INSERT INTO "bills" ("id", "user_id", "complex_id", "apartment", "resident_name", "period", "period_key", "amount", "paid", "paid_date", "method", "services", "created_at") VALUES ('СЧ-24-115-2026-12', 'res-1', 'comfort', '24-115', 'Айгерим Садыкова', 'Декабрь 2026', '2026-12', '42650', TRUE, '08.12.2026', 'Neon E2E', '[{"id":"maintenance","hint":"Уборка, охрана, текущий ремонт дома","name":"Содержание и ремонт","amount":14500},{"id":"heating","hint":"Тепло в квартире и подъезде","name":"Отопление","amount":11520},{"id":"cold","hint":"По счётчику или нормативу","name":"Холодная вода","amount":5540},{"id":"hot","hint":"Подогрев и подача воды","name":"Горячая вода","amount":4270},{"id":"power","hint":"Свет в квартире и на ОДН","name":"Электроэнергия","amount":4270},{"id":"garbage","hint":"Твёрдые коммунальные отходы","name":"Вывоз мусора","amount":2550}]', '2026-12-08T20:30:20.547Z');

INSERT INTO "payments" ("id", "user_id", "apartment", "resident", "complex_id", "type", "amount", "date", "status", "period", "created_at") VALUES ('TX-10421', 'res-1', '24-115', 'Айгерим Садыкова', 'comfort', 'payment', '42650', '08.12.2026', 'paid', 'Декабрь 2026', '2026-12-08T20:30:20.593Z');
INSERT INTO "payments" ("id", "user_id", "apartment", "resident", "complex_id", "type", "amount", "date", "status", "period", "created_at") VALUES ('TX-9901DACE', 'res-1', '24-115', 'Айгерим Садыкова', 'comfort', 'payment', '42650', '08.12.2026', 'paid', 'Декабрь 2026', '2026-12-08T20:33:42.432Z');

INSERT INTO "meters" ("id", "user_id", "period", "cold", "hot", "power", "created_at") VALUES ('m-2026-10-res-1', 'res-1', '2026-10', '110', '74', '2850', '2026-12-09T18:42:26.316Z');
INSERT INTO "meters" ("id", "user_id", "period", "cold", "hot", "power", "created_at") VALUES ('m-2026-11-res-1', 'res-1', '2026-11', '120', '82', '3100', '2026-12-09T18:42:26.322Z');
INSERT INTO "meters" ("id", "user_id", "period", "cold", "hot", "power", "created_at") VALUES ('res-1-2026-12', 'res-1', '2026-12', '140', '90', '3350', '2026-12-08T20:33:42.530Z');

INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('10ccc8dc-8da9-48f6-978f-202bc0a899fc', 'u-dispatcher', 'Новая заявка', 'DC-775786 · Установка фильтра очистки', 'request', FALSE, 'requests', '2026-12-13T22:09:35.796Z');
INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('2ec7d639-95c8-4e32-b821-04f012ef1c34', 'res-1', 'Новая заявка', 'DC-275602 · уйцуйцу', 'request', TRUE, 'requests', '2026-12-09T07:44:35.614Z');
INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('5a254999-b068-4581-8201-a8771b968f19', 'u-dispatcher', 'Новая заявка', 'DC-775587 · Замена смесителя в ванной', 'request', FALSE, 'requests', '2026-12-13T22:09:35.601Z');
INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('9288c108-5deb-4c3c-9065-f6b356a81428', 'res-1', 'Новая заявка', 'DC-774162 · теет очень сильно кран', 'request', TRUE, 'requests', '2026-12-09T06:29:34.174Z');
INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('d7c73b7f-6078-442e-9364-82b83da81d69', 'res-1', 'Платёж принят', 'Декабрь 2026 · 42 650 ₸', 'payment', TRUE, 'finance', '2026-12-08T20:33:42.437Z');
INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('n1', 'res-1', 'Новая заявка', 'DC-2481 · Триумф Астаны, кв. 24-115', 'request', TRUE, 'requests', '2026-12-08T20:30:20.584Z');
INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('n2', 'res-1', 'Платёж принят', 'Квартира 24-115 · 42 650 ₸', 'payment', TRUE, 'finance', '2026-12-08T20:30:20.587Z');
INSERT INTO "notifications" ("id", "user_id", "title", "text", "kind", "read", "target", "created_at") VALUES ('n3', 'res-1', 'Новое объявление', 'Плановое отключение воды 15 февраля', 'announcement', TRUE, 'announcements', '2026-12-08T20:30:20.590Z');

INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-1', 'comfort', 'P1-01', '—', '—', '—', 'free', '2026-12-08T20:58:52.036Z');
INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-2', 'comfort', 'P1-02', '12-48', 'Е. Омаров', 'Kia Sportage 412 BB 01', 'reserved', '2026-12-08T20:58:52.039Z');
INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-3', 'comfort', 'P1-03', '—', '—', '—', 'free', '2026-12-08T20:58:52.041Z');
INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-4', 'comfort', 'P1-04', '31-88', 'А. Мусина', 'Hyundai Tucson 305 CC 01', 'occupied', '2026-12-08T20:58:52.042Z');
INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-5', 'comfort', 'P1-05', '—', 'Гостевая зона', '—', 'reserved', '2026-12-08T20:58:52.044Z');
INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-6', 'comfort', 'P1-06', '27-207', 'Г. Ахметова', 'Chevrolet Cobalt 118 DD 01', 'occupied', '2026-12-08T20:58:52.045Z');
INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-7', 'comfort', 'P2-01', '—', 'Ремонт покрытия', '—', 'unavailable', '2026-12-08T20:58:52.047Z');
INSERT INTO "parking_spaces" ("id", "complex_id", "number", "apartment", "owner", "car", "status", "created_at") VALUES ('p-8', 'comfort', 'P2-02', '18-96', 'С. Нурланова', 'Lada Vesta 210 EE 01', 'occupied', '2026-12-08T20:58:52.048Z');

INSERT INTO "cleaning_tasks" ("id", "complex_id", "zone", "employee", "date", "time", "work", "status", "created_at") VALUES ('cl-1-comfort', 'comfort', 'Подъезд №1 · этажи 1–9', 'Жанар Рахимова', '13.02.2025', '08:00–10:00', 'Влажная уборка', 'completed', '2026-12-08T20:58:52.055Z');
INSERT INTO "cleaning_tasks" ("id", "complex_id", "zone", "employee", "date", "time", "work", "status", "created_at") VALUES ('cl-2-comfort', 'comfort', 'Дворовая территория', 'Ермек Беков', '13.02.2025', '10:00–12:00', 'Очистка территории', 'inProgress', '2026-12-08T20:58:52.057Z');
INSERT INTO "cleaning_tasks" ("id", "complex_id", "zone", "employee", "date", "time", "work", "status", "created_at") VALUES ('cl-3-comfort', 'comfort', 'Паркинг · сектор A', 'Алия Исаева', '14.02.2025', '09:00–11:00', 'Механизированная уборка', 'planned', '2026-12-08T20:58:52.058Z');
INSERT INTO "cleaning_tasks" ("id", "complex_id", "zone", "employee", "date", "time", "work", "status", "created_at") VALUES ('cl-4-comfort', 'comfort', 'Подъезд №3 · этажи 1–12', 'Жанар Рахимова', '12.02.2025', '15:00–17:00', 'Генеральная уборка', 'overdue', '2026-12-08T20:58:52.062Z');

INSERT INTO "announcements" ("id", "complex_id", "title", "text", "kind", "published", "author_name", "created_at") VALUES ('a-1', 'comfort', 'Отключение горячей воды 15 февраля', 'С 10:00 до 14:00 в 3 и 4 подъездах. Холодная вода останется.', 'water', TRUE, 'Управляющая компания', '2026-12-08T20:58:52.063Z');
INSERT INTO "announcements" ("id", "complex_id", "title", "text", "kind", "published", "author_name", "created_at") VALUES ('a-2', 'comfort', 'Обслуживание лифта в секции 3', 'Завтра с 9:00 до 12:00 лифт будет остановлен. Пользуйтесь секцией 2.', 'work', TRUE, 'Управляющая компания', '2026-12-08T20:58:52.065Z');
INSERT INTO "announcements" ("id", "complex_id", "title", "text", "kind", "published", "author_name", "created_at") VALUES ('a-3', 'comfort', 'Новые тарифы с 1 марта', 'Содержание жилья: 128 ₸/м². Подробности — у управляющего.', 'money', TRUE, 'Управляющая компания', '2026-12-08T20:58:52.069Z');
INSERT INTO "announcements" ("id", "complex_id", "title", "text", "kind", "published", "author_name", "created_at") VALUES ('a-4', 'comfort', 'Собрание собственников 20 февраля', 'Во дворе в 19:00. Выберем ремонт подъездов и бюджет на год.', 'meeting', TRUE, 'Управляющая компания', '2026-12-08T20:58:52.070Z');
INSERT INTO "announcements" ("id", "complex_id", "title", "text", "kind", "published", "author_name", "created_at") VALUES ('a-5', 'comfort', 'Субботник во дворе', '22 марта в 10:00. Приходите с детьми — будут чай и игры.', 'work', TRUE, 'Управляющая компания', '2026-12-08T20:58:52.074Z');

INSERT INTO "conversations" ("id", "complex_id", "resident_id", "title", "subtitle", "resident_title", "resident_subtitle", "created_at", "updated_at", "is_general") VALUES ('conv-general', NULL, NULL, 'Общий чат', 'Все жители и сотрудники', NULL, NULL, '2026-12-09T18:57:53.119Z', '2026-12-09T19:06:19.509Z', TRUE);
INSERT INTO "conversations" ("id", "complex_id", "resident_id", "title", "subtitle", "resident_title", "resident_subtitle", "created_at", "updated_at", "is_general") VALUES ('conv-manager', 'comfort', NULL, 'Карина Темирова', 'Управляющий · Северный Парк', NULL, NULL, '2026-12-09T09:08:18.593Z', '2026-12-09T09:08:18.593Z', FALSE);
INSERT INTO "conversations" ("id", "complex_id", "resident_id", "title", "subtitle", "resident_title", "resident_subtitle", "created_at", "updated_at", "is_general") VALUES ('conv-resident-2', 'comfort', NULL, 'Марат Алимов', 'Житель · кв. 52', NULL, NULL, '2026-12-09T09:08:18.644Z', '2026-12-09T09:08:18.644Z', FALSE);
INSERT INTO "conversations" ("id", "complex_id", "resident_id", "title", "subtitle", "resident_title", "resident_subtitle", "created_at", "updated_at", "is_general") VALUES ('conv-tech', 'comfort', 'res-1', 'Данияр Нуртаев', 'Сантехник · Триумф Астаны', 'Данияр Нуртаев', 'Сантехник по вашей заявке', '2026-12-09T09:08:18.591Z', '2026-12-09T18:42:26.560Z', FALSE);
INSERT INTO "conversations" ("id", "complex_id", "resident_id", "title", "subtitle", "resident_title", "resident_subtitle", "created_at", "updated_at", "is_general") VALUES ('conv-uk', 'comfort', 'res-1', 'Айгерим Садыкова', 'Житель · кв. 24-115', 'Управляющая компания', 'Диспетчер · отвечает с 8:00 до 20:00', '2026-12-09T09:08:18.588Z', '2026-12-09T09:17:20.913Z', FALSE);

INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-1', 'conv-uk', 'res-1', 'Айгерим Садыкова', 'Здравствуйте! Подскажите, когда приедет специалист?', '2025-02-13T04:46:00.000Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-2', 'conv-uk', 'u-manager', 'Саян Абдрахманов', 'Добрый день! Специалист назначен и будет у вас до 12:00.', '2025-02-13T04:50:00.000Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-3', 'conv-uk', 'res-1', 'Айгерим Садыкова', 'Спасибо, специалист уже приехал.', '2025-02-13T05:24:00.000Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-4', 'conv-tech', 'emp-1', 'Данияр Нуртаев', 'Сегодня буду у вас после 14:00, дома кто-то будет?', '2025-02-13T05:12:00.000Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-5', 'conv-manager', 'u-manager', 'Карина Темирова', 'Проверьте обращения за вечер', '2025-02-12T13:10:00.000Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-6', 'conv-resident-2', 'u-dispatcher', 'Алина Касенова', 'Когда восстановят освещение?', '2025-02-12T12:40:00.000Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-e138bf55-fd61-4429-95d7-8d051f96b981', 'conv-general', 'u-manager', 'Саян Абдрахманов', 'как у вас у всех дела', '2026-12-09T19:03:17.807Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-ed584927-ef49-4add-96e6-24f1cbb6ad59', 'conv-tech', 'res-1', 'Айгерим Садыкова', 'да буду', '2026-12-09T18:42:26.556Z');
INSERT INTO "messages" ("id", "conversation_id", "sender_id", "sender_name", "text", "created_at") VALUES ('msg-general-1', 'conv-general', 'u-admin', 'Администрация', 'Добро пожаловать в общий чат DomControl! Здесь можно задать вопрос соседям, сотрудникам УК и управляющему.', '2026-12-09T18:57:53.178Z');

INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'billing', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'change_request_status', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'assign_workers', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'own_meters', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'manage_own_complex', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'platform_settings', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'add_employees', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'view_all_complexes', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('accountant', 'create_requests', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'billing', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'add_employees', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'create_requests', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'assign_workers', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'change_request_status', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'platform_settings', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'view_all_complexes', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'manage_own_complex', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('director', 'own_meters', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'own_meters', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'view_all_complexes', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'manage_own_complex', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'create_requests', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'assign_workers', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'change_request_status', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'billing', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'add_employees', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('dispatcher', 'platform_settings', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'manage_own_complex', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'platform_settings', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'change_request_status', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'create_requests', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'add_employees', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'billing', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'view_all_complexes', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'own_meters', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('manager', 'assign_workers', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'add_employees', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'manage_own_complex', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'platform_settings', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'own_meters', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'view_all_complexes', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'billing', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'create_requests', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'assign_workers', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('resident', 'change_request_status', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'platform_settings', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'view_all_complexes', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'billing', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'add_employees', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'create_requests', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'change_request_status', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'own_meters', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'manage_own_complex', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('superadmin', 'assign_workers', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'add_employees', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'assign_workers', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'billing', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'own_meters', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'create_requests', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'view_all_complexes', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'platform_settings', FALSE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'change_request_status', TRUE);
INSERT INTO "role_permissions" ("role", "permission", "allowed") VALUES ('technician', 'manage_own_complex', FALSE);

INSERT INTO "app_meta" ("key", "value") VALUES ('seed_version', '5');


