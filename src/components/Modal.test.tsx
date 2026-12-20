import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Modal } from './Modal';

describe('Modal Component', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    title: 'テストモーダル',
  };

  it('isOpen が false の場合、何もレンダリングしないこと', () => {
    const { container } = render(
      <Modal {...defaultProps} isOpen={false}>
        <div>モーダルのコンテンツ</div>
      </Modal>
    );
    expect(container.firstChild).toBeNull();
  });

  it('isOpen が true の場合、タイトルとコンテンツをレンダリングすること', () => {
    render(
      <Modal {...defaultProps}>
        <div>モーダルのコンテンツ</div>
      </Modal>
    );

    // タイトルが表示されているか確認
    expect(screen.getByText('テストモーダル')).toBeInTheDocument();
    
    // コンテンツが表示されているか確認
    expect(screen.getByText('モーダルのコンテンツ')).toBeInTheDocument();
  });

  it('閉じるボタンをクリックしたときに onClose が呼び出されること', () => {
    const onCloseMock = vi.fn();
    render(
      <Modal {...defaultProps} onClose={onCloseMock}>
        <div>モーダルのコンテンツ</div>
      </Modal>
    );

    // 閉じるボタンを取得 (sr-onlyのテキスト "Close" を含むボタン、またはaria-label/役割など)
    // Modal.tsx では:
    // <button onClick={onClose} ...>
    //   <span className="sr-only">Close</span>
    //   ...
    // </button>
    // なので、テキストが "Close" である要素の親ボタンか、getByRole('button') を使う
    const closeButton = screen.getByRole('button', { name: '閉じる' });
    fireEvent.click(closeButton);

    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  // 候補7（アクセシビリティ底上げ）の回帰テスト
  it('dialog ロールとタイトルの関連付けを持つこと', () => {
    render(
      <Modal {...defaultProps}>
        <div>モーダルのコンテンツ</div>
      </Modal>
    );
    const dialog = screen.getByRole('dialog', { name: 'テストモーダル' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('開いたらダイアログ本体へフォーカスが移ること', () => {
    render(
      <Modal {...defaultProps}>
        <button type="button">中のボタン</button>
      </Modal>
    );
    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  it('Escape キーで onClose が呼び出されること', () => {
    const onCloseMock = vi.fn();
    render(
      <Modal {...defaultProps} onClose={onCloseMock}>
        <div>モーダルのコンテンツ</div>
      </Modal>
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it('Tab はモーダル内を循環し、背景へ抜けないこと', () => {
    render(
      <Modal {...defaultProps}>
        <button type="button">最初のボタン</button>
        <button type="button">最後のボタン</button>
      </Modal>
    );
    const last = screen.getByRole('button', { name: '最後のボタン' });
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    // 先頭は閉じるボタン
    expect(screen.getByRole('button', { name: '閉じる' })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
  });

  it('閉じたら開く前にフォーカスがあった要素へ戻ること', () => {
    const { rerender } = render(
      <>
        <button type="button">開くボタン</button>
        <Modal {...defaultProps} isOpen={false}>
          <div>モーダルのコンテンツ</div>
        </Modal>
      </>
    );
    const opener = screen.getByRole('button', { name: '開くボタン' });
    opener.focus();

    rerender(
      <>
        <button type="button">開くボタン</button>
        <Modal {...defaultProps} isOpen>
          <div>モーダルのコンテンツ</div>
        </Modal>
      </>
    );
    expect(screen.getByRole('dialog')).toHaveFocus();

    rerender(
      <>
        <button type="button">開くボタン</button>
        <Modal {...defaultProps} isOpen={false}>
          <div>モーダルのコンテンツ</div>
        </Modal>
      </>
    );
    expect(opener).toHaveFocus();
  });
});
