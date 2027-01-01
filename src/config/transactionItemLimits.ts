/** 记录备注（小票备注）的最大字符数，与服务端校验一致。 */
export const transactionNoteMaxLength = 2000;

/** 明细备注 UI 与服务端共用的最大字符数，与 transaction_item_note_check 一致。 */
export const transactionItemNoteMaxLength = 1000;

/** 拍照记账一次按商品名查分类的上限（一张小票的明细数）。 */
export const itemNoteCategoriesMaxNotes = 100;
