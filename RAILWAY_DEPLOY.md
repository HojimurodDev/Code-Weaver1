# Railway Deploy Qo'llanmasi

Bu loyihani Railway.app platformasiga deploy qilish uchun qadamlar:

## 1. Tayyorgarlik
- `DATABASE_URL` o'zgaruvchisini Railway'dagi Postgres bazasiga ulaymiz.
- `TELEGRAM_BOT_TOKEN` va `REQUIRED_CHANNEL` sirli kalitlarini Railway'da sozlaymiz.

## 2. Deploy Qadamlari
1. Railway account oching va yangi project yarating.
2. "Provision PostgreSQL" ni tanlang.
3. GitHub orqali ushbu repositoryni ulang.
4. "Variables" bo'limiga quyidagilarni qo'shing:
   - `TELEGRAM_BOT_TOKEN`: Bot tokeningiz
   - `SESSION_SECRET`: Tasodifiy matn
   - `REQUIRED_CHANNEL`: @kanalingiz
5. Build Command: `npm run build`
6. Start Command: `npm run start`

## 3. Botni sozlash
- Botfatherr'dan `/setinline` buyrug'i orqali Inline Mode'ni yoqing.
