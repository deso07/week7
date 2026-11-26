// Неделя 7 — SPL Tokens и Token Extensions.
// Создаёт свой токен (Token-2022 с расширением metadata), минтит его себе,
// переводит часть на адрес получателя и читает метаданные обратно.
//
// Запуск: npm run token
// Переменные: RPC (по умолчанию devnet), WALLET (по умолчанию ~/.config/solana/id.json),
//             RECIPIENT (кому отправить токены).
import fs from "fs";
import os from "os";
import path from "path";
import {
  Connection, Keypair, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  ExtensionType, TOKEN_2022_PROGRAM_ID, TYPE_SIZE, LENGTH_SIZE,
  createInitializeMetadataPointerInstruction, createInitializeMintInstruction,
  getMintLen, getOrCreateAssociatedTokenAccount, mintTo, transferChecked,
  getAccount, getTokenMetadata,
} from "@solana/spl-token";
import { createInitializeInstruction, pack, type TokenMetadata } from "@solana/spl-token-metadata";

const RPC = process.env.RPC ?? "https://api.devnet.solana.com";
const WALLET = process.env.WALLET ?? path.join(os.homedir(), ".config/solana/id.json");
const RECIPIENT = new PublicKey(process.env.RECIPIENT ?? "FrqjvfUoUUtcsFnHcEyQuKnSaaYPEpDBiLJ6NHAzZCn8");

const DECIMALS = 6;
const SUPPLY = 1_000_000;   // сколько токенов выпустить себе
const SEND = 1_000;         // сколько отправить получателю
const units = (n: number) => BigInt(n) * 10n ** BigInt(DECIMALS);
const cluster = RPC.includes("devnet") ? "?cluster=devnet" : `?cluster=custom&customUrl=${encodeURIComponent(RPC)}`;
const tx = (s: string) => `https://explorer.solana.com/tx/${s}${cluster}`;
const addr = (a: PublicKey) => `https://explorer.solana.com/address/${a.toBase58()}${cluster}`;

async function main() {
  const conn = new Connection(RPC, "confirmed");
  const payer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET, "utf8"))));
  const mint = Keypair.generate();
  console.log("Кошелёк :", payer.publicKey.toBase58());
  console.log("Баланс  :", (await conn.getBalance(payer.publicKey)) / 1e9, "SOL\n");

  // 1. Mint с расширением MetadataPointer + сами метаданные внутри mint-аккаунта
  const metadata: TokenMetadata = {
    mint: mint.publicKey,
    updateAuthority: payer.publicKey,
    name: "Builders Token",
    symbol: "BLDR",
    uri: "https://raw.githubusercontent.com/solana-developers/opos-asset/main/assets/DeveloperPortal/metadata.json",
    additionalMetadata: [],
  };
  const mintLen = getMintLen([ExtensionType.MetadataPointer]);
  const metaLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const rent = await conn.getMinimumBalanceForRentExemption(mintLen + metaLen);

  const createTx = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer.publicKey, newAccountPubkey: mint.publicKey,
      space: mintLen, lamports: rent, programId: TOKEN_2022_PROGRAM_ID,
    }),
    createInitializeMetadataPointerInstruction(mint.publicKey, payer.publicKey, mint.publicKey, TOKEN_2022_PROGRAM_ID),
    createInitializeMintInstruction(mint.publicKey, DECIMALS, payer.publicKey, null, TOKEN_2022_PROGRAM_ID),
    createInitializeInstruction({
      programId: TOKEN_2022_PROGRAM_ID, metadata: mint.publicKey, updateAuthority: payer.publicKey,
      mint: mint.publicKey, mintAuthority: payer.publicKey,
      name: metadata.name, symbol: metadata.symbol, uri: metadata.uri,
    }),
  );
  const s1 = await sendAndConfirmTransaction(conn, createTx, [payer, mint]);
  console.log("[1/4] Токен создан:", mint.publicKey.toBase58());
  console.log("      tx:", tx(s1));

  // 2. Выпуск (mint) на свой токен-аккаунт
  const mine = await getOrCreateAssociatedTokenAccount(conn, payer, mint.publicKey, payer.publicKey, false, "confirmed", undefined, TOKEN_2022_PROGRAM_ID);
  const s2 = await mintTo(conn, payer, mint.publicKey, mine.address, payer, units(SUPPLY), [], undefined, TOKEN_2022_PROGRAM_ID);
  console.log(`[2/4] Выпущено ${SUPPLY} BLDR на ${mine.address.toBase58()}`);
  console.log("      tx:", tx(s2));

  // 3. Перевод получателю
  const theirs = await getOrCreateAssociatedTokenAccount(conn, payer, mint.publicKey, RECIPIENT, true, "confirmed", undefined, TOKEN_2022_PROGRAM_ID);
  const s3 = await transferChecked(conn, payer, mine.address, mint.publicKey, theirs.address, payer, units(SEND), DECIMALS, [], undefined, TOKEN_2022_PROGRAM_ID);
  console.log(`[3/4] Отправлено ${SEND} BLDR → ${RECIPIENT.toBase58()}`);
  console.log("      tx:", tx(s3));

  // 4. Проверка: балансы и метаданные с цепочки
  const a = await getAccount(conn, mine.address, "confirmed", TOKEN_2022_PROGRAM_ID);
  const b = await getAccount(conn, theirs.address, "confirmed", TOKEN_2022_PROGRAM_ID);
  const meta = await getTokenMetadata(conn, mint.publicKey, "confirmed", TOKEN_2022_PROGRAM_ID);
  console.log("[4/4] Проверка");
  console.log("      мой баланс        :", Number(a.amount) / 10 ** DECIMALS);
  console.log("      баланс получателя :", Number(b.amount) / 10 ** DECIMALS);
  console.log("      metadata          :", meta?.name, meta?.symbol, meta?.additionalMetadata);

  const out = {
    network: RPC, wallet: payer.publicKey.toBase58(), mint: mint.publicKey.toBase58(),
    myTokenAccount: mine.address.toBase58(), recipient: RECIPIENT.toBase58(), recipientTokenAccount: theirs.address.toBase58(),
    txs: { create: s1, mint: s2, transfer: s3 }, explorer: { mint: addr(mint.publicKey) },
  };
  fs.writeFileSync("token-result.json", JSON.stringify(out, null, 2));
  console.log("\nСохранено в token-result.json. Mint в Explorer:", addr(mint.publicKey));
}

main().catch((e) => { console.error(e); process.exit(1); });
