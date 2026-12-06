CREATE INDEX IF NOT EXISTS library_loan_borrower_idx ON library."LibraryLoan"("borrowerId");
CREATE UNIQUE INDEX IF NOT EXISTS library_copy_one_open_loan ON library."LibraryLoanItem"("bookCopyId")
  WHERE status IN ('BORROWED','OVERDUE');
