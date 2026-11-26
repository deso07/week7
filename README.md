# Неделя 7 — SPL Tokens и Token Extensions

Свой токен **BLDR** (Builders Token) на Solana Devnet. Сделан на Token-2022 с расширением **metadata**: имя, символ и ссылка хранятся прямо в mint-аккаунте, отдельная программа Metaplex не нужна.

Скрипт `src/token.ts` делает всё по шагам:

1. **Создаёт mint**: аккаунт токена с расширением `MetadataPointer` и метаданными (`Builders Token`, `BLDR`, 6 знаков).
2. **Минтит** 1 000 000 BLDR на мой токен-аккаунт (ATA).
3. **Переводит** 1 000 BLDR на адрес `FrqjvfUoUUtcsFnHcEyQuKnSaaYPEpDBiLJ6NHAzZCn8` (`transferChecked`, ATA получателя создаётся автоматически).
4. **Проверяет** балансы обоих и читает метаданные обратно из блокчейна.

## Запуск

```bash
solana config set --url devnet
solana balance              # нужно ~0.05 SOL, если меньше — https://faucet.solana.com
npm install
npm run token
```

Другой кошелёк или получатель: `WALLET=путь/к/keypair.json RECIPIENT=<адрес> npm run token`.

## Результат

| | |
|---|---|
| Mint (токен) | `7225JUKDdpr4xnoghj1NHAC1NSMsqpH8hf3MWa83bxFt` · [Explorer](https://explorer.solana.com/address/7225JUKDdpr4xnoghj1NHAC1NSMsqpH8hf3MWa83bxFt?cluster=devnet) |
| Мой кошелёк | `6JL2kjkgP1tqZhNgYY5sWGuNQY2PxCwpW6c3Sv4smxWh` |
| Создание токена | [tx](https://explorer.solana.com/tx/gr8CSHs6Tbz3w8aV9156cqHS6R5Ao1hKdJqEimzYsRBzjaGnq76CXMy2Qxx6yKKHvW7xJHxnFUr9DbuxybedfmC?cluster=devnet) |
| Выпуск 1 000 000 BLDR | [tx](https://explorer.solana.com/tx/4w1mvJfKDbLDWnzzBnpChRGt9yzpsjqgmzC8aafahBEVYJpDuUoTMmNfPbwiAp7wv5DPkmnAG181mmBYoGms6mCp?cluster=devnet) |
| Перевод 1 000 BLDR | [tx](https://explorer.solana.com/tx/3CFaMRXNnNgRtxEBMk8n47VuS44K3Gfvhja87Gu1nJ2Gz8PaQ5TbxbpACLb1Hx8Bn5qX2UY9g7reUkJ7Lqs3WaqV?cluster=devnet) |

Все адреса и подписи — в `token-result.json`.

## Что важно

- **Mint authority** — мой кошелёк: только он может выпускать новые BLDR.
- **ATA** (Associated Token Account) — стандартный токен-аккаунт для пары «кошелёк + токен». Его адрес вычисляется, поэтому отправителю не нужно спрашивать у получателя адрес счёта.
- **Token-2022 metadata** хранит метаданные внутри самого mint, а не в отдельном аккаунте Metaplex.
- `transferChecked` дополнительно сверяет mint и decimals, поэтому перевод «не того» токена или с неверной точностью не пройдёт.
