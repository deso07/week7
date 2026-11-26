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
| Mint (токен) | `<MINT>` · [Explorer](https://explorer.solana.com/address/<MINT>?cluster=devnet) |
| Мой кошелёк | `<WALLET>` |
| Создание токена | [tx](https://explorer.solana.com/tx/<TX_CREATE>?cluster=devnet) |
| Выпуск 1 000 000 BLDR | [tx](https://explorer.solana.com/tx/<TX_MINT>?cluster=devnet) |
| Перевод 1 000 BLDR | [tx](https://explorer.solana.com/tx/<TX_TRANSFER>?cluster=devnet) |

Значения берутся из `token-result.json`, который скрипт сохраняет после запуска.

## Что важно

- **Mint authority** — мой кошелёк: только он может выпускать новые BLDR.
- **ATA** (Associated Token Account) — стандартный токен-аккаунт для пары «кошелёк + токен». Его адрес вычисляется, поэтому отправителю не нужно спрашивать у получателя адрес счёта.
- **Token-2022 metadata** хранит метаданные внутри самого mint, а не в отдельном аккаунте Metaplex.
- `transferChecked` дополнительно сверяет mint и decimals, поэтому перевод «не того» токена или с неверной точностью не пройдёт.
