; H19.SYSTEM: Don Hopkins' ProDOS Forth with its H19 terminal, 1986-1989, from its bytes.
; Made by packages/cabinet/scripts/asm65.mjs from h19.yml. Change the facts there and make it again
; until the first edit to the code; from then on this file is the source.

IP           = $0B
W            = $0E

	.org $0800

; The file loads at $2000 and starts here, wherever it is.
COLD_ENTRY:
	cld
	clc
	bcc relocate
	cld
	jmp L1CD8

	.byte $00,$00,$00,$00          ; ....
L080C:
	.byte $2F,$1B                  ; /.
L080E:
	.byte $00                      ; .
L080F:
	.byte $BE,$FA,$00,$60,$00,$FF,$01,$00 ; >z.`....
	.byte $02,$1F,$00,$01,$00,$A2,$79,$A2 ; ....."y"
	.byte $79,$0C,$92,$1E,$41,$F2,$91,$8E ; y...Ar..
	.byte $15,$6F,$1B,$70,$7A,$0B,$94,$0A ; .o.pz...
	.byte $62,$BE,$1C,$6E,$1C,$85,$5A,$B7 ; b>.n..Z7
	.byte $1B,$BF,$18,$65,$74,$13,$18,$0E ; .?.et...
	.byte $22,$7E,$F4,$7F,$94,$7F,$50,$0C ; "~t...P.
	.byte $8E,$3F,$55,$50,$44      ; .?UPD
; Find out where we are running, and if it isn't $0800, copy the pages from $2000 down.
; The rest, from $4000, is already in place. The serial ring is $2800-$3FFF, between the two.
relocate:
	jsr $FF58
	tsx
	lda $0100,x
	cmp #$20
	bne L0878
	sta $01
	lda #$08
	sta $03
	lda #$00
	tay
	sta $00
	sta $02
L0864:
	lda ($00),y
	sta ($02),y
	iny
	bne L0864
	lda $03
	cmp #$1F
	beq L0878
	inc $01
	inc $03
	jmp L0864

L0878:
	jmp L44C6

n_LIT:
	.byte $83,"LI",'T'|$80
	.word $0000
w_LIT:
	.word L0883
L0883:
	lda (IP),y
	pha
	inc IP
	bne L088C
	inc $0C
L088C:
	lda (IP),y
L088E:
	inc IP
	bne L0894
	inc $0C
L0894:
	dex
	dex
L0896:
	sta $01,x
	pla
	sta $00,x
L089B:
	ldy #$01
L089D:
	lda (IP),y
	sta $0F
	dey
	lda (IP),y
	sta W
	clc
	lda IP
	adc #$02
	sta IP
	bcc L08B1
	inc $0C
L08B1:
	jmp $000D

	.byte $00,$00,$00              ; ...
n_CLIT:
	.byte $84,"CLI",'T'|$80
	.word n_LIT
w_CLIT:
	.word L08C0
L08C0:
	lda (IP),y
	pha
	tya
	beq L088E
L08C6:
	asl a
	sta $02
L08C9:
	lda $00,x
	sta $0003,y
	inx
	iny
	cpy $02
	bne L08C9
	ldy #$00
	rts

n_EXECUTE:
	.byte $87,"EXECUT",'E'|$80
	.word n_CLIT
w_EXECUTE:
	.word L08E3
L08E3:
	lda $00,x
	sta W
	lda $01,x
	sta $0F
	inx
	inx
	jmp $000D

n_BRANCH:
	.byte $86,"BRANC",'H'|$80
	.word n_EXECUTE
w_BRANCH:
	.word L08FB
L08FB:
	clc
	lda (IP),y
	adc IP
	pha
	iny
	lda (IP),y
	adc $0C
	sta $0C
	pla
	sta IP
	jmp L089D

n_0BRANCH:
	.byte $87,"0BRANC",'H'|$80
	.word n_BRANCH
w_0BRANCH:
	.word L091A
L091A:
	lda $00,x
	ora $01,x
	inx
	inx
	cmp #$00
	beq L08FB
L0924:
	clc
	lda IP
	adc #$02
	sta IP
	bcc L092F
	inc $0C
L092F:
	jmp L089B

n_paren_LOOP_end:
	.byte $86,"(LOOP",')'|$80
	.word n_0BRANCH
w_paren_LOOP_end:
	.word L093D
L093D:
	stx $12
	tsx
	inc $0101,x
	bne L0948
	inc $0102,x
L0948:
	clc
	lda $0103,x
	sbc $0101,x
	lda $0104,x
	sbc $0102,x
L0955:
	ldx $12
	asl a
	bcc L08FB
	pla
	pla
	pla
	pla
	jmp L0924

n_paren_plus_LOOP_end:
	.byte $87,"(+LOOP",')'|$80
	.word n_paren_LOOP_end
w_paren_plus_LOOP_end:
	.word L096D
L096D:
	inx
	inx
	stx $12
	lda $FF,x
	pha
	pha
	lda $FE,x
	tsx
	inx
	inx
	clc
	adc $0101,x
	sta $0101,x
	pla
	adc $0102,x
	sta $0102,x
	pla
	bpl L0948
	clc
	lda $0101,x
	sbc $0103,x
	lda $0102,x
	sbc $0104,x
	jmp L0955

n_paren_DO_end:
	.byte $84,"(DO",')'|$80
	.word n_paren_plus_LOOP_end
w_paren_DO_end:
	.word L09A4
L09A4:
	lda $03,x
	pha
	lda $02,x
	pha
	lda $01,x
	pha
	lda $00,x
	pha
L09B0:
	inx
	inx
L09B2:
	inx
	inx
	jmp L089B

n_I:
	.byte $81,'I'|$80
	.word n_paren_DO_end
w_I:
	.word L0CA2
n_DIGIT:
	.byte $85,"DIGI",'T'|$80
	.word n_I
w_DIGIT:
	.word L09C7
L09C7:
	sec
	lda $02,x
	sbc #$30
	bmi L09E4
	cmp #$0A
	bmi L09D9
	sec
	sbc #$07
	cmp #$0A
	bmi L09E4
L09D9:
	cmp $00,x
	bpl L09E4
	sta $02,x
	inx
	inx
	jmp L0EE4

L09E4:
	inx
	inx
	inx
	inx
	jmp L0EE8

n_paren_FIND_end:
	.byte $86,"(FIND",')'|$80
	.word n_DIGIT
w_paren_FIND_end:
	.word L09F6
L09F6:
	lda #$02
	jsr L08C6
	stx $12
L09FD:
	ldy #$00
	lda ($03),y
	eor ($05),y
	and #$3F
	bne L0A31
L0A07:
	iny
	lda ($03),y
	eor ($05),y
	asl a
	bne L0A2F
	bcc L0A07
	ldx $12
	dex
	dex
	dex
	dex
	clc
	tya
	adc #$05
	adc $03
	sta $02,x
	lda #$00
	tay
	sta $01,x
	adc $04
	sta $03,x
	lda ($03),y
	sta $00,x
	jmp L0EE4

L0A2F:
	bcs L0A36
L0A31:
	iny
	lda ($03),y
	bpl L0A31
L0A36:
	iny
	lda ($03),y
	tax
	iny
	lda ($03),y
	sta $04
	stx $03
	ora $03
	bne L09FD
	ldx $12
	jmp L0EE8

n_ENCLOSE:
	.byte $87,"ENCLOS",'E'|$80
	.word n_paren_FIND_end
w_ENCLOSE:
	.word L0A56
L0A56:
	lda #$02
	jsr L08C6
	txa
	sec
	sbc #$08
	tax
	sty $01,x
	sty $03,x
L0A64:
	lda ($05),y
	cmp $03
	bne L0A74
	iny
	bne L0A64
	inc $01,x
	inc $06
	jmp L0A64

L0A74:
	lda $01,x
	sta $05,x
	sty $04,x
L0A7A:
	lda ($05),y
	bne L0A89
	sty $02,x
	sty $00,x
	lda $01,x
	sta $03,x
	jmp L089B

L0A89:
	cmp $03
	beq L0A97
	iny
	bne L0A7A
	inc $01,x
	inc $06
	jmp L0A7A

L0A97:
	sty $02,x
	lda $01,x
	sta $03,x
	iny
	bne L0AA2
	inc $01,x
L0AA2:
	sty $00,x
	jmp L089B

n_EMIT:
	.byte $84,"EMI",'T'|$80
	.word n_ENCLOSE
w_EMIT:
	.word L0ECB
	.byte $14                      ; .
n_KEY:
	.byte $83,"KE",'Y'|$80
	.word n_EMIT
w_KEY:
	.word L0ECB
	.byte $10                      ; .
n_q_TERMINAL:
	.byte $89,"?TERMINA",'L'|$80
	.word n_KEY
w_q_TERMINAL:
	.word L0ECB
	.byte $16                      ; .
n_CR:
	.byte $82,"C",'R'|$80
	.word n_q_TERMINAL
w_CR:
	.word L0ECB
	.byte $18                      ; .
n_ESCKEY:
	.byte $86,"ESCKE",'Y'|$80
	.word n_CR
w_ESCKEY:
	.word L0ECB
	.byte $12                      ; .
n_CMOVE:
	.byte $85,"CMOV",'E'|$80
	.word n_ESCKEY
w_CMOVE:
	.word L0AE7
L0AE7:
	lda $02,x
	sta L0B13
	lda $03,x
	sta L0B14
	lda $04,x
	sta L0B10
	lda $05,x
	sta L0B11
	txa
	clc
	adc #$06
	sta $12
	lda $01,x
	sta $04
	lda $00,x
	sta $03
	tax
	jmp L0B1F

L0B0D:
	dec $04
L0B0F:
L0B10 = * + 1
L0B11 = * + 2
	lda $BE00,y
L0B13 = * + 1
L0B14 = * + 2
	sta L080C,y
	iny
	bne L0B1E
	inc L0B11
	inc L0B14
L0B1E:
	dex
L0B1F:
	bne L0B0F
	lda $04
	bne L0B0D
	ldx $12
	jmp L089B

n_UM_star:
	.byte $83,"UM",'*'|$80
	.word n_CMOVE
w_UM_star:
	.word L0B32
L0B32:
	lda $00,x
	sta $03
	lda $01,x
	sta $04
	sty $05
	sty $06
	lda $02,x
	sta L0B56
	lda $03,x
	sta L0B5C
	ldy #$10
L0B4A:
	asl $05
	rol $06
	rol $03
	rol $04
	bcc L0B65
	clc
L0B56 = * + 1
	lda #$00
	adc $05
	sta $05
L0B5C = * + 1
	lda #$01
	adc $06
	sta $06
	bcc L0B65
	inc $03
L0B65:
	dey
	bne L0B4A
	lda $03
	sta $00,x
	lda $04
	sta $01,x
	lda $05
	sta $02,x
	lda $06
	sta $03,x
	jmp L089B

n_UM_slash:
	.byte $83,"UM",'/'|$80
	.word n_UM_star
w_UM_slash:
	.word L0B83
L0B83:
	lda $04,x
	asl a
	sta $05
	lda $05,x
	rol a
	sta $06
	lda $02,x
	sta $07
	lda $03,x
	sta $08
	lda $00,x
	sta L0BAB
	lda $01,x
	sta L0BB0
	lda #$10
	sta $03
L0BA3:
	rol $07
	rol $08
	sec
	lda $07
L0BAB = * + 1
	sbc #$08
	tay
	lda $08
L0BB0 = * + 1
	sbc #$00
	bcc L0BB7
	sty $07
	sta $08
L0BB7:
	rol $05
	rol $06
	dec $03
	bne L0BA3
	lda $05
	sta $02,x
	lda $06
	sta $03,x
	lda $07
	sta $04,x
	lda $08
	sta $05,x
	jmp L09B2

n_AND:
	.byte $83,"AN",'D'|$80
	.word n_UM_slash
w_AND:
	.word L0BDA
L0BDA:
	lda $00,x
	and $02,x
	pha
	lda $01,x
	and $03,x
	inx
	inx
	jmp L0896

n_OR:
	.byte $82,"O",'R'|$80
	.word n_AND
w_OR:
	.word L0BEF
L0BEF:
	lda $00,x
	ora $02,x
	pha
	lda $01,x
	ora $03,x
	inx
	inx
	jmp L0896

n_XOR:
	.byte $83,"XO",'R'|$80
	.word n_OR
w_XOR:
	.word L0C05
L0C05:
	lda $00,x
	eor $02,x
	pha
	lda $01,x
	eor $03,x
	inx
	inx
	jmp L0896

n_SP_at:
	.byte $83,"SP",'@'|$80
	.word n_XOR
w_SP_at:
	.word L0C1B
L0C1B:
	txa
L0C1C:
	pha
	lda #$00
	jmp L0894

n_SP_store:
	.byte $83,"SP",'!'|$80
	.word n_SP_at
w_SP_store:
	.word L0C2A
L0C2A:
	ldy L0F93
	lda ($10),y
	tax
	jmp L089B

n_RP_store:
	.byte $83,"RP",'!'|$80
	.word n_SP_store
w_RP_store:
	.word L0C3B
L0C3B:
	stx $12
	ldy L0FA4
	lda ($10),y
	tax
	txs
	ldx $12
	jmp L089B

n_EXIT:
	.byte $84,"EXI",'T'|$80
	.word n_RP_store
w_EXIT:
	.word L0C52
L0C52:
	pla
	sta IP
	pla
	sta $0C
	jmp L089B

n_LEAVE:
	.byte $85,"LEAV",'E'|$80
	.word n_EXIT
w_LEAVE:
	.word L0C65
L0C65:
	stx $12
	tsx
	lda $0101,x
	sta $0103,x
	lda $0102,x
	sta $0104,x
	ldx $12
	jmp L089B

n_gt_R:
	.byte $82,">",'R'|$80
	.word n_LEAVE
w_gt_R:
	.word L0C80
L0C80:
	lda $01,x
	pha
	lda $00,x
	pha
	jmp L09B2

n_R_gt:
	.byte $82,"R",'>'|$80
	.word n_gt_R
w_R_gt:
	.word L0C90
L0C90:
	dex
	dex
	pla
	sta $00,x
	pla
	sta $01,x
	jmp L089B

n_R_at:
	.byte $82,"R",'@'|$80
	.word n_R_gt
w_R_at:
	.word L0CA2
L0CA2:
	stx $12
	tsx
	lda $0101,x
	pha
	lda $0102,x
	ldx $12
	jmp L0894

n_0_eq:
	.byte $82,"0",'='|$80
	.word n_R_at
w_0_eq:
	.word L0CB8
L0CB8:
	lda $00,x
	ora $01,x
	bne L0CBF
L0CBE:
	dey
L0CBF:
	sty $00,x
	sty $01,x
	jmp L089B

n_0_lt:
	.byte $82,"0",'<'|$80
	.word n_0_eq
w_0_lt:
	.word L0CCD
L0CCD:
	lda $01,x
	bpl L0CBF
	bmi L0CBE
n_plus:
	.byte $81,'+'|$80
	.word n_0_lt
w_plus:
	.word L0CD9
L0CD9:
	clc
	lda $00,x
	adc $02,x
	sta $02,x
	lda $01,x
	adc $03,x
	sta $03,x
	jmp L09B2

n_D_plus:
	.byte $82,"D",'+'|$80
	.word n_plus
w_D_plus:
	.word L0CF0
L0CF0:
	clc
	lda $02,x
	adc $06,x
	sta $06,x
	lda $03,x
	adc $07,x
	sta $07,x
	lda $00,x
	adc $04,x
	sta $04,x
	lda $01,x
	adc $05,x
	sta $05,x
	jmp L09B0

n_NEGATE:
	.byte $86,"NEGAT",'E'|$80
	.word n_D_plus
w_NEGATE:
	.word L0D17
L0D17:
	sec
L0D18:
	tya
	sbc $00,x
	sta $00,x
	tya
	sbc $01,x
	sta $01,x
	jmp L089B

n_DNEGATE:
	.byte $87,"DNEGAT",'E'|$80
	.word n_NEGATE
w_DNEGATE:
	.word L0D31
L0D31:
	sec
	tya
	sbc $02,x
	sta $02,x
	tya
	sbc $03,x
	sta $03,x
	jmp L0D18

n_OVER:
	.byte $84,"OVE",'R'|$80
	.word n_DNEGATE
w_OVER:
	.word L0D48
L0D48:
	dex
	dex
	lda $04,x
	sta $00,x
	lda $05,x
	sta $01,x
	jmp L089B

n_DROP:
	.byte $84,"DRO",'P'|$80
	.word n_OVER
w_DROP:
	.word L09B2
n_SWAP:
	.byte $84,"SWA",'P'|$80
	.word n_DROP
w_SWAP:
	.word L0D67
L0D67:
	lda $00,x
	ldy $02,x
	sty $00,x
	sta $02,x
	lda $01,x
	ldy $03,x
	sty $01,x
	sta $03,x
	jmp L089B

n_DUP:
	.byte $83,"DU",'P'|$80
	.word n_SWAP
w_DUP:
	.word L0D82
L0D82:
	dex
	dex
	lda $02,x
	sta $00,x
	lda $03,x
	sta $01,x
	jmp L089B

n_plus_store:
	.byte $82,"+",'!'|$80
	.word n_DUP
w_plus_store:
	.word L0D96
L0D96:
	clc
	lda ($00,x)
	adc $02,x
	sta ($00,x)
	inc $00,x
	bne L0DA3
	inc $01,x
L0DA3:
	lda ($00,x)
	adc $03,x
	sta ($00,x)
	jmp L09B0

n_TOGGLE:
	.byte $86,"TOGGL",'E'|$80
	.word n_plus_store
w_TOGGLE:
	.word L0DB7
L0DB7:
	lda ($02,x)
	eor $00,x
	sta ($02,x)
	inc $02,x
	bne L0DC3
	inc $03,x
L0DC3:
	lda ($02,x)
	eor $01,x
	sta ($02,x)
	jmp L09B0

n_at:
	.byte $81,'@'|$80
	.word n_TOGGLE
w_at:
	.word L0DD2
L0DD2:
	lda ($00,x)
	tay
	inc $00,x
	bne L0DDB
	inc $01,x
L0DDB:
	lda ($00,x)
	sta $01,x
	sty $00,x
	jmp L089B

n_C_at:
	.byte $82,"C",'@'|$80
	.word n_at
w_C_at:
	.word L0DEB
L0DEB:
	lda ($00,x)
	sta $00,x
	sty $01,x
	jmp L089B

n_store:
	.byte $81,'!'|$80
	.word n_C_at
w_store:
	.word L0DFA
L0DFA:
	lda $02,x
	sta ($00,x)
	inc $00,x
	bne L0E04
	inc $01,x
L0E04:
	lda $03,x
	sta ($00,x)
	jmp L09B0

n_C_store:
	.byte $82,"C",'!'|$80
	.word n_store
w_C_store:
	.word L0E12
L0E12:
	lda $02,x
	sta ($00,x)
	jmp L09B0

n_colon:
	.byte $C1,':'|$80
	.word n_C_store
w_colon:
	.word DOCOL
	.word w_q_EXEC
	.word w_SP_at
	.word w_CSP
	.word w_store
	.word w_CURRENT
	.word w_at
	.word w_CONTEXT
	.word w_store
	.word w_CREATE
	.word w_SMUDGE
	.word w_rbrack
	.word w_paren_semi_CODE_end
DOCOL:
	lda $0C
	pha
	lda IP
	pha
	clc
	lda W
	adc #$02
	sta IP
	tya
	adc $0F
	sta $0C
	jmp L089B

	.byte $00,$00,$00              ; ...
n_semi:
	.byte $C1,';'|$80
	.word n_colon
w_semi:
	.word DOCOL
	.word w_q_CSP
	.word w_COMPILE
	.word w_EXIT
	.word w_SMUDGE
	.word w_lbrack
	.word w_EXIT
n_CONSTANT:
	.byte $88,"CONSTAN",'T'|$80
	.word n_semi
w_CONSTANT:
	.word DOCOL
	.word w_CREATE
	.word w_comma
	.word w_paren_semi_CODE_end
DOCON:
	ldy #$02
	lda (W),y
	pha
	iny
	lda (W),y
	jmp L0894

n_VARIABLE:
	.byte $88,"VARIABL",'E'|$80
	.word n_CONSTANT
w_VARIABLE:
	.word DOCOL
	.word w_0
	.word w_CONSTANT
	.word w_paren_semi_CODE_end
DOVAR:
	clc
	lda W
	adc #$02
	pha
	tya
	adc $0F
	jmp L0894

n_USER:
	.byte $84,"USE",'R'|$80
	.word n_VARIABLE
w_USER:
	.word DOCOL
	.word w_CONSTANT
	.word w_paren_semi_CODE_end
DOUSER:
	ldy #$02
	clc
	lda (W),y
	adc $10
	pha
	lda #$00
	adc $11
	jmp L0894

n_VECTOR:
	.byte $86,"VECTO",'R'|$80
	.word n_USER
w_VECTOR:
	.word DOCOL
	.word w_CREATE
	.word w_C_comma
	.word w_paren_semi_CODE_end
L0ECB:
	ldy #$02
	lda (W),y
	tay
	lda ($10),y
	sta W
	iny
	lda ($10),y
	sta $0F
	ldy #$00
	jmp $000D

n_0:
	.byte $81,'0'|$80
	.word n_VECTOR
w_0:
	.word L0EEA
L0EE4:
	ldy #$FF
	bne L0EEA
L0EE8:
	ldy #$00
L0EEA:
	dex
	dex
	sty $00,x
	sty $01,x
	jmp L089B

n_1:
	.byte $81,'1'|$80
	.word n_0
w_1:
	.word L0EF9
L0EF9:
	lda #$01
	jmp L0C1C

n_1__2:
	.byte $82,"-",'1'|$80
	.word n_1
w_1__2:
	.word L0F05
L0F05:
	dey
	bne L0EEA
n_2:
	.byte $81,'2'|$80
	.word n_1__2
w_2:
	.word L0F0E
L0F0E:
	lda #$02
	jmp L0C1C

n_3:
	.byte $81,'3'|$80
	.word n_2
w_3:
	.word L0F19
L0F19:
	lda #$03
	jmp L0C1C

n_4:
	.byte $81,'4'|$80
	.word n_3
w_4:
	.word L0F24
L0F24:
	lda #$04
	jmp L0C1C

n_BL:
	.byte $82,"B",'L'|$80
	.word n_4
w_BL:
	.word DOCON
	.word $0020
n_C_slash_L:
	.byte $83,"C/",'L'|$80
	.word n_BL
w_C_slash_L:
	.word DOCON
	.word $0028
n_FIRST:
	.byte $85,"FIRS",'T'|$80
	.word n_C_slash_L
w_FIRST:
	.word DOVAR
	.byte $F0,$A1                  ; p!
n_LIMIT:
	.byte $85,"LIMI",'T'|$80
	.word n_FIRST
w_LIMIT:
	.word DOVAR
	.byte $00,$B2                  ; .2
n_B_slash_BUF:
	.byte $85,"B/BU",'F'|$80
	.word n_LIMIT
w_B_slash_BUF:
	.word DOCON
	.word $0400
n_B_slash_SCR:
	.byte $85,"B/SC",'R'|$80
	.word n_B_slash_BUF
w_B_slash_SCR:
	.word DOCON
	.word $0001
n_plus_ORIGIN:
	.byte $87,"+ORIGI",'N'|$80
	.word n_B_slash_SCR
w_plus_ORIGIN:
	.word DOCOL
	.word w_LIT
	.word $0800
	.word w_plus
	.word w_EXIT
n_UAREA:
	.byte $85,"UARE",'A'|$80
	.word n_plus_ORIGIN
w_UAREA:
	.word DOUSER
	.byte $02                      ; .
n_TOS:
	.byte $83,"TO",'S'|$80
	.word n_UAREA
w_TOS:
	.word DOUSER
L0F93:
	.byte $04                      ; .
n_BOS:
	.byte $83,"BO",'S'|$80
	.word n_TOS
w_BOS:
	.word DOUSER
	.byte $06                      ; .
n_S0:
	.byte $82,"S",'0'|$80
	.word n_BOS
w_S0:
	.word DOUSER
L0FA4:
	.byte $08                      ; .
n_TIB:
	.byte $83,"TI",'B'|$80
	.word n_S0
w_TIB:
	.word DOUSER
	.byte $0A                      ; .
n_WIDTH:
	.byte $85,"WIDT",'H'|$80
	.word n_TIB
w_WIDTH:
	.word DOUSER
	.byte $0C                      ; .
n_WARNING:
	.byte $87,"WARNIN",'G'|$80
	.word n_WIDTH
w_WARNING:
	.word DOUSER
	.byte $0E                      ; .
n_lt_KEY_gt:
	.byte $85,"<KEY",'>'|$80
	.word n_WARNING
w_lt_KEY_gt:
	.word DOUSER
	.byte $10                      ; .
n_lt_ESCKEY_gt:
	.byte $88,"<ESCKEY",'>'|$80
	.word n_lt_KEY_gt
w_lt_ESCKEY_gt:
	.word DOUSER
	.byte $12                      ; .
n_lt_EMIT_gt:
	.byte $86,"<EMIT",'>'|$80
	.word n_lt_ESCKEY_gt
w_lt_EMIT_gt:
	.word DOUSER
	.byte $14                      ; .
n_lt_q_TERMINAL_gt:
	.byte $8B,"<?TERMINAL",'>'|$80
	.word n_lt_EMIT_gt
w_lt_q_TERMINAL_gt:
	.word DOUSER
	.byte $16                      ; .
n_lt_CR_gt:
	.byte $84,"<CR",'>'|$80
	.word n_lt_q_TERMINAL_gt
w_lt_CR_gt:
	.word DOUSER
	.byte $18                      ; .
n_lt_EXPECT_gt:
	.byte $88,"<EXPECT",'>'|$80
	.word n_lt_CR_gt
w_lt_EXPECT_gt:
	.word DOUSER
	.byte $1A                      ; .
n_lt_QUIT_gt:
	.byte $86,"<QUIT",'>'|$80
	.word n_lt_EXPECT_gt
w_lt_QUIT_gt:
	.word DOUSER
	.byte $1C                      ; .
n_FENCE:
	.byte $85,"FENC",'E'|$80
	.word n_lt_QUIT_gt
w_FENCE:
	.word DOUSER
	.byte $1E                      ; .
n_DP:
	.byte $82,"D",'P'|$80
	.word n_FENCE
w_DP:
	.word DOUSER
	.byte $20                      ;  
n_VOC_LINK:
	.byte $88,"VOC-LIN",'K'|$80
	.word n_DP
w_VOC_LINK:
	.word DOUSER
	.byte $22                      ; "
n_lt_WARM_gt:
	.byte $86,"<WARM",'>'|$80
	.word n_VOC_LINK
w_lt_WARM_gt:
	.word DOUSER
L104C:
	.byte $24                      ; $
n_lt_COLD_gt:
	.byte $86,"<COLD",'>'|$80
	.word n_lt_WARM_gt
w_lt_COLD_gt:
	.word DOUSER
L1058:
	.byte $26                      ; &
n_lt_MEMTOP_gt:
	.byte $88,"<MEMTOP",'>'|$80
	.word n_lt_COLD_gt
w_lt_MEMTOP_gt:
	.word DOUSER
	.byte $28                      ; (
n_lt_ABORT_gt:
	.byte $87,"<ABORT",'>'|$80
	.word n_lt_MEMTOP_gt
w_lt_ABORT_gt:
	.word DOUSER
	.byte $2A                      ; *
n_lt_ERROR_gt:
	.byte $87,"<ERROR",'>'|$80
	.word n_lt_ABORT_gt
w_lt_ERROR_gt:
	.word DOUSER
	.byte $2C                      ; ,
n_lt_WORD_gt:
	.byte $86,"<WORD",'>'|$80
	.word n_lt_ERROR_gt
w_lt_WORD_gt:
	.word DOUSER
	.byte $2E                      ; .
n_lt_NUMBER_gt:
	.byte $88,"<NUMBER",'>'|$80
	.word n_lt_WORD_gt
w_lt_NUMBER_gt:
	.word DOUSER
	.byte $30                      ; 0
n_BLOCK_FILE:
	.byte $8A,"BLOCK-FIL",'E'|$80
	.word n_lt_NUMBER_gt
w_BLOCK_FILE:
	.word DOUSER
	.byte $40                      ; @
n_num_TIB:
	.byte $84,"#TI",'B'|$80
	.word n_BLOCK_FILE
w_num_TIB:
	.word DOUSER
	.byte $42                      ; B
n_BLK:
	.byte $83,"BL",'K'|$80
	.word n_num_TIB
w_BLK:
	.word DOUSER
	.byte $44                      ; D
n_gt_IN:
	.byte $83,">I",'N'|$80
	.word n_BLK
w_gt_IN:
	.word DOUSER
	.byte $46                      ; F
n_OUT:
	.byte $83,"OU",'T'|$80
	.word n_gt_IN
w_OUT:
	.word DOUSER
L10CF:
	.byte $48                      ; H
n_SCR:
	.byte $83,"SC",'R'|$80
	.word n_OUT
w_SCR:
	.word DOUSER
	.byte $4A                      ; J
n_OFFSET:
	.byte $86,"OFFSE",'T'|$80
	.word n_SCR
w_OFFSET:
	.word DOUSER
	.byte $4C                      ; L
n_CONTEXT:
	.byte $87,"CONTEX",'T'|$80
	.word n_OFFSET
w_CONTEXT:
	.word DOUSER
	.byte $4E                      ; N
n_CURRENT:
	.byte $87,"CURREN",'T'|$80
	.word n_CONTEXT
w_CURRENT:
	.word DOUSER
	.byte $50                      ; P
n_STATE:
	.byte $85,"STAT",'E'|$80
	.word n_CURRENT
w_STATE:
	.word DOUSER
	.byte $52                      ; R
n_BASE:
	.byte $84,"BAS",'E'|$80
	.word n_STATE
w_BASE:
	.word DOUSER
	.byte $54                      ; T
n_DPL:
	.byte $83,"DP",'L'|$80
	.word n_BASE
w_DPL:
	.word DOUSER
	.byte $56                      ; V
n_FLD:
	.byte $83,"FL",'D'|$80
	.word n_DPL
w_FLD:
	.word DOUSER
	.byte $58                      ; X
n_CSP:
	.byte $83,"CS",'P'|$80
	.word n_FLD
w_CSP:
	.word DOUSER
	.byte $5A                      ; Z
n_HLD:
	.byte $83,"HL",'D'|$80
	.word n_CSP
w_HLD:
	.word DOUSER
	.byte $5C                      ; \
n_SPAN:
	.byte $84,"SPA",'N'|$80
	.word n_HLD
w_SPAN:
	.word DOUSER
	.byte $5E                      ; ^
n_ERR_gt_IN:
	.byte $86,"ERR>I",'N'|$80
	.word n_SPAN
w_ERR_gt_IN:
	.word DOUSER
	.byte $60                      ; `
n_ERRBLK:
	.byte $86,"ERRBL",'K'|$80
	.word n_ERR_gt_IN
w_ERRBLK:
	.word DOUSER
	.byte $62                      ; b
n_AREG:
	.byte $84,"ARE",'G'|$80
	.word n_ERRBLK
w_AREG:
	.word DOUSER
L1163:
	.byte $64                      ; d
n_XREG:
	.byte $84,"XRE",'G'|$80
	.word n_AREG
w_XREG:
	.word DOUSER
L116D:
	.byte $66                      ; f
n_YREG:
	.byte $84,"YRE",'G'|$80
	.word n_XREG
w_YREG:
	.word DOUSER
L1177:
	.byte $68                      ; h
n_PREG:
	.byte $84,"PRE",'G'|$80
	.word n_YREG
w_PREG:
	.word DOUSER
L1181:
	.byte $6A                      ; j
n_1_plus:
	.byte $82,"1",'+'|$80
	.word n_PREG
w_1_plus:
	.word L1189
L1189:
	inc $00,x
	bne L118F
	inc $01,x
L118F:
	jmp L089B

n_2_plus:
	.byte $82,"2",'+'|$80
	.word n_1_plus
w_2_plus:
	.word L1199
L1199:
	inc $00,x
	bne L119F
	inc $01,x
L119F:
	jmp L1189

n_HERE:
	.byte $84,"HER",'E'|$80
	.word n_2_plus
w_HERE:
	.word DOCOL
	.word w_DP
	.word w_at
	.word w_EXIT
n_ALLOT:
	.byte $85,"ALLO",'T'|$80
	.word n_HERE
w_ALLOT:
	.word DOCOL
	.word w_DP
	.word w_plus_store
	.word w_EXIT
n_comma:
	.byte $81,','|$80
	.word n_ALLOT
w_comma:
	.word DOCOL
	.word w_HERE
	.word w_store
	.word w_2
	.word w_ALLOT
	.word w_EXIT
n_C_comma:
	.byte $82,"C",','|$80
	.word n_comma
w_C_comma:
	.word DOCOL
	.word w_HERE
	.word w_C_store
	.word w_1
	.word w_ALLOT
	.word w_EXIT
n_dash:
	.byte $81,'-'|$80
	.word n_C_comma
w_dash:
	.word L11E8
L11E8:
	sec
	lda $02,x
	sbc $00,x
	sta $02,x
	lda $03,x
	sbc $01,x
	sta $03,x
	jmp L09B2

n_eq:
	.byte $81,'='|$80
	.word n_dash
w_eq:
	.word L11FE
L11FE:
	lda $02,x
	cmp $00,x
	bne L120B
	lda $03,x
	cmp $01,x
	bne L120B
L120A:
	dey
L120B:
	sty $02,x
	sty $03,x
	jmp L09B2

n_U_lt:
	.byte $82,"U",'<'|$80
	.word n_eq
w_U_lt:
	.word L1219
L1219:
	lda $03,x
	cmp $01,x
	bne L1223
	lda $02,x
	cmp $00,x
L1223:
	bcc L120A
	bcs L120B
n_lt:
	.byte $81,'<'|$80
	.word n_U_lt
w_lt:
	.word L122D
L122D:
	lda $02,x
	cmp $00,x
	lda $03,x
	sbc $01,x
	bvc L1239
	eor #$80
L1239:
	bpl L120B
	bmi L120A
n_gt:
	.byte $81,'>'|$80
	.word n_lt
w_gt:
	.word DOCOL
	.word w_SWAP
	.word w_lt
	.word w_EXIT
n_ROT:
	.byte $83,"RO",'T'|$80
	.word n_gt
w_ROT:
	.word L1251
L1251:
	lda $04,x
	pha
	ldy $05,x
	lda $03,x
	sta $05,x
	lda $02,x
	sta $04,x
	lda $01,x
	sta $03,x
	lda $00,x
	sta $02,x
	sty $01,x
	pla
	sta $00,x
	jmp L089B

n_SPACE:
	.byte $85,"SPAC",'E'|$80
	.word n_ROT
w_SPACE:
	.word DOCOL
	.word w_BL
	.word w_EMIT
	.word w_EXIT
n_NOOP:
	.byte $84,"NOO",'P'|$80
	.word n_SPACE
w_NOOP:
	.word L089B
n_q_DUP:
	.byte $84,"?DU",'P'|$80
	.word n_NOOP
w_q_DUP:
	.word L1290
L1290:
	ldy $00,x
	bne L129B
	lda $01,x
	bne L129D
	jmp L089B

L129B:
	lda $01,x
L129D:
	dex
	dex
	sty $00,x
	sta $01,x
	jmp L089B

n_TRAVERSE:
	.byte $88,"TRAVERS",'E'|$80
	.word n_q_DUP
w_TRAVERSE:
	.word DOCOL
	.word w_SWAP
t_12B5:
	.word w_OVER
	.word w_plus
	.word w_CLIT
	.byte $7F
	.word w_OVER
	.word w_C_at
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_12B5 - *)
	.word w_SWAP
	.word w_DROP
	.word w_EXIT
n_LATEST:
	.byte $86,"LATES",'T'|$80
	.word n_TRAVERSE
w_LATEST:
	.word DOCOL
	.word w_CURRENT
	.word w_at
	.word w_at
	.word w_EXIT
n_LFA:
	.byte $83,"LF",'A'|$80
	.word n_LATEST
w_LFA:
	.word DOCOL
	.word w_CLIT
	.byte $04
	.word w_dash
	.word w_EXIT
n_CFA:
	.byte $83,"CF",'A'|$80
	.word n_LFA
w_CFA:
	.word DOCOL
	.word w_2
	.word w_dash
	.word w_EXIT
n_NFA:
	.byte $83,"NF",'A'|$80
	.word n_CFA
w_NFA:
	.word DOCOL
	.word w_CLIT
	.byte $05
	.word w_dash
	.word w_LIT
	.word $FFFF
	.word w_TRAVERSE
	.word w_EXIT
n_gt_BODY:
	.byte $85,">BOD",'Y'|$80
	.word n_NFA
w_gt_BODY:
	.word DOCOL
	.word w_1
	.word w_TRAVERSE
	.word w_CLIT
	.byte $05
	.word w_plus
	.word w_EXIT
n_q_ERROR:
	.byte $86,"?ERRO",'R'|$80
	.word n_gt_BODY
w_q_ERROR:
	.word DOCOL
	.word w_SWAP
	.word w_0BRANCH
	.word .loword(t_133D - *)
	.word w_ERROR
	.word w_BRANCH
	.word .loword(t_133F - *)
t_133D:
	.word w_DROP
t_133F:
	.word w_EXIT
n_q_COMP:
	.byte $85,"?COM",'P'|$80
	.word n_q_ERROR
w_q_COMP:
	.word DOCOL
	.word w_STATE
	.word w_at
	.word w_0_eq
	.word w_CLIT
	.byte $11
	.word w_q_ERROR
	.word w_EXIT
n_q_EXEC:
	.byte $85,"?EXE",'C'|$80
	.word n_q_COMP
w_q_EXEC:
	.word DOCOL
	.word w_STATE
	.word w_at
	.word w_CLIT
	.byte $12
	.word w_q_ERROR
	.word w_EXIT
n_q_PAIRS:
	.byte $86,"?PAIR",'S'|$80
	.word n_q_EXEC
w_q_PAIRS:
	.word DOCOL
	.word w_dash
	.word w_CLIT
	.byte $13
	.word w_q_ERROR
	.word w_EXIT
n_q_CSP:
	.byte $84,"?CS",'P'|$80
	.word n_q_PAIRS
w_q_CSP:
	.word DOCOL
	.word w_SP_at
	.word w_CSP
	.word w_at
	.word w_dash
	.word w_CLIT
	.byte $14
	.word w_q_ERROR
	.word w_EXIT
n_q_LOADING:
	.byte $88,"?LOADIN",'G'|$80
	.word n_q_CSP
w_q_LOADING:
	.word DOCOL
	.word w_BLK
	.word w_at
	.word w_0_eq
	.word w_CLIT
	.byte $16
	.word w_q_ERROR
	.word w_EXIT
n_COMPILE:
	.byte $87,"COMPIL",'E'|$80
	.word n_q_LOADING
w_COMPILE:
	.word DOCOL
	.word w_q_COMP
	.word w_R_gt
	.word w_DUP
	.word w_2_plus
	.word w_gt_R
	.word w_at
	.word w_comma
	.word w_EXIT
n_lbrack:
	.byte $C1,'['|$80
	.word n_COMPILE
w_lbrack:
	.word DOCOL
	.word w_0
	.word w_STATE
	.word w_store
	.word w_EXIT
n_rbrack:
	.byte $81,']'|$80
	.word n_lbrack
w_rbrack:
	.word DOCOL
	.word w_CLIT
	.byte $C0
	.word w_STATE
	.word w_store
	.word w_EXIT
n_SMUDGE:
	.byte $86,"SMUDG",'E'|$80
	.word n_rbrack
w_SMUDGE:
	.word DOCOL
	.word w_LATEST
	.word w_CLIT
	.byte $20
	.word w_TOGGLE
	.word w_EXIT
n_HEX:
	.byte $83,"HE",'X'|$80
	.word n_SMUDGE
w_HEX:
	.word DOCOL
	.word w_CLIT
	.byte $10
	.word w_BASE
	.word w_store
	.word w_EXIT
n_DECIMAL:
	.byte $87,"DECIMA",'L'|$80
	.word n_HEX
w_DECIMAL:
	.word DOCOL
	.word w_CLIT
	.byte $0A
	.word w_BASE
	.word w_store
	.word w_EXIT
n_BINARY:
	.byte $86,"BINAR",'Y'|$80
	.word n_DECIMAL
w_BINARY:
	.word DOCOL
	.word w_CLIT
	.byte $02
	.word w_BASE
	.word w_store
	.word w_EXIT
n_paren_semi_CODE_end:
	.byte $87,"(;CODE",')'|$80
	.word n_BINARY
w_paren_semi_CODE_end:
	.word DOCOL
	.word w_R_gt
	.word w_LATEST
	.word w_gt_BODY
	.word w_CFA
	.word w_store
	.word w_EXIT
n_semi_CODE:
	.byte $C5,";COD",'E'|$80
	.word n_paren_semi_CODE_end
w_semi_CODE:
	.word DOCOL
	.word w_q_CSP
	.word w_COMPILE
	.word w_paren_semi_CODE_end
L1462:
	.byte $D3,$13,$85,$12,$BD,$4D,$50,$0C ; S...=MP.
n_lt_BUILDS:
	.byte $87,"<BUILD",'S'|$80
	.word n_semi_CODE
w_lt_BUILDS:
	.word DOCOL
	.word w_0
	.word w_CONSTANT
	.word w_EXIT
n_DOES_gt:
	.byte $85,"DOES",'>'|$80
	.word n_lt_BUILDS
w_DOES_gt:
	.word DOCOL
	.word w_R_gt
	.word w_LATEST
	.word w_gt_BODY
	.word w_store
	.word w_paren_semi_CODE_end
L1490:
	lda $0C
	pha
	lda IP
	pha
	ldy #$02
	lda (W),y
	sta IP
	iny
	lda (W),y
	sta $0C
	clc
	lda W
	adc #$04
	pha
	lda $0F
	adc #$00
	jmp L0894

n_COUNT:
	.byte $85,"COUN",'T'|$80
	.word n_DOES_gt
w_COUNT:
	.word L14B8
L14B8:
	lda ($00,x)
	inc $00,x
	bne L14C0
	inc $01,x
L14C0:
	jmp L0C1C

n_TYPE:
	.byte $84,"TYP",'E'|$80
	.word n_COUNT
w_TYPE:
	.word DOCOL
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_14E8 - *)
	.word w_OVER
	.word w_plus
	.word w_SWAP
	.word w_paren_DO_end
t_14DA:
	.word w_I
	.word w_C_at
	.word w_EMIT
	.word w_paren_LOOP_end
	.word .loword(t_14DA - *)
	.word w_BRANCH
	.word .loword(t_14EA - *)
t_14E8:
	.word w_DROP
t_14EA:
	.word w_EXIT
n_TRAILING:
	.byte $89,"-TRAILIN",'G'|$80
	.word n_TYPE
w_TRAILING:
	.word DOCOL
	.word w_DUP
	.word w_0
	.word w_paren_DO_end
t_1500:
	.word w_OVER
	.word w_OVER
	.word w_plus
	.word w_1
	.word w_dash
	.word w_C_at
	.word w_BL
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_151A - *)
	.word w_LEAVE
	.word w_BRANCH
	.word .loword(t_151E - *)
t_151A:
	.word w_1
	.word w_dash
t_151E:
	.word w_paren_LOOP_end
	.word .loword(t_1500 - *)
	.word w_EXIT
n_paren_dot_quote_end:
	.byte $84,"(.",$22,')'|$80
	.word n_TRAILING
w_paren_dot_quote_end:
	.word DOCOL
	.word w_R_at
	.word w_COUNT
	.word w_DUP
	.word w_1_plus
	.word w_R_gt
	.word w_plus
	.word w_gt_R
	.word w_TYPE
	.word w_EXIT
n_dot_quote:
	.byte $C2,".",'"'|$80
	.word n_paren_dot_quote_end
w_dot_quote:
	.word DOCOL
	.word w_CLIT
	.byte $22
	.word w_STATE
	.word w_at
	.word w_0BRANCH
	.word .loword(t_1561 - *)
	.word w_COMPILE
	.word w_paren_dot_quote_end
	.word w_WORD
	.word w_C_at
	.word w_1_plus
	.word w_ALLOT
	.word w_BRANCH
	.word .loword(t_1567 - *)
t_1561:
	.word w_WORD
	.word w_COUNT
	.word w_TYPE
t_1567:
	.word w_EXIT
n_dot_paren:
	.byte $C2,".",'('|$80
	.word n_dot_quote
w_dot_paren:
	.word DOCOL
	.word w_CLIT
	.byte $29
	.word w_BRANCH
	.word $FFD4
n_EXPECT:
	.byte $86,"EXPEC",'T'|$80
	.word n_dot_paren
w_EXPECT:
	.word L0ECB
	.byte $1A                      ; .
n_paren_EXPECT_end:
	.byte $88,"(EXPECT",')'|$80
	.word n_EXPECT
w_paren_EXPECT_end:
	.word DOCOL
	.word w_0
	.word w_SPAN
	.word w_store
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_1662 - *)
	.word w_OVER
	.word w_plus
	.word w_OVER
	.word w_paren_DO_end
t_15A4:
	.word w_ESCKEY
	.word w_DUP
	.word w_CLIT
	.byte $15
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_15CA - *)
	.word w_DROP
	.word w_CLIT
	.byte $24
	.word w_C_at
	.word w_CLIT
	.byte $28
	.word w_at
	.word w_plus
	.word w_C_at
	.word w_CLIT
	.byte $7F
	.word w_AND
	.word w_BRANCH
	.word .loword(t_1644 - *)
t_15CA:
	.word w_DUP
	.word w_CLIT
	.byte $08
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_15FB - *)
	.word w_OVER
	.word w_I
	.word w_eq
	.word w_NEGATE
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_15E9 - *)
	.word w_0
	.word w_I
	.word w_store
t_15E9:
	.word w_DUP
	.word w_R_gt
	.word w_2
	.word w_dash
	.word w_plus
	.word w_gt_R
	.word w_dash
	.word w_BRANCH
	.word .loword(t_1652 - *)
t_15FB:
	.word w_DUP
	.word w_CLIT
	.byte $0D
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_1617 - *)
	.word w_0
	.word w_I
	.word w_store
	.word w_DROP
	.word w_CLIT
	.byte $20
	.word w_LEAVE
	.word w_BRANCH
	.word .loword(t_1652 - *)
t_1617:
	.word w_DUP
	.word w_CLIT
	.byte $18
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_1644 - *)
	.word w_DROP
	.word w_0
	.word w_OVER
	.word w_store
	.word w_R_gt
	.word w_DROP
	.word w_DUP
	.word w_1
	.word w_dash
	.word w_gt_R
	.word w_CLIT
	.byte $5C
	.word w_EMIT
	.word w_CR
	.word w_CLIT
	.byte $07
	.word w_BRANCH
	.word .loword(t_1652 - *)
t_1644:
	.word w_DUP
	.word w_I
	.word w_C_store
	.word w_0
	.word w_I
	.word w_1_plus
	.word w_store
t_1652:
	.word w_EMIT
	.word w_I
	.word w_OVER
	.word w_dash
	.word w_SPAN
	.word w_store
	.word w_paren_LOOP_end
	.word .loword(t_15A4 - *)
t_1662:
	.word w_DROP
	.word w_EXIT
n_QUERY:
	.byte $85,"QUER",'Y'|$80
	.word n_paren_EXPECT_end
w_QUERY:
	.word DOCOL
	.word w_TIB
	.word w_at
	.word w_CLIT
	.byte $FE
	.word w_EXPECT
	.word w_0
	.word w_gt_IN
	.word w_store
	.word w_EXIT
n_dash__2:
	.byte $C0,$A0
	.word n_QUERY
w_dash__2:
	.word DOCOL
	.word w_BLK
	.word w_at
	.word w_0BRANCH
	.word .loword(t_16B7 - *)
	.word w_1
	.word w_BLK
	.word w_plus_store
	.word w_0
	.word w_gt_IN
	.word w_store
	.word w_BLK
	.word w_at
	.word w_0
	.word w_B_slash_SCR
	.word w_UM_slash
	.word w_DROP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_16B3 - *)
	.word w_q_EXEC
	.word w_R_gt
	.word w_DROP
t_16B3:
	.word w_BRANCH
	.word .loword(t_16BB - *)
t_16B7:
	.word w_R_gt
	.word w_DROP
t_16BB:
	.word w_EXIT
n_FILL:
	.byte $84,"FIL",'L'|$80
	.word n_dash__2
w_FILL:
	.word DOCOL
	.word w_SWAP
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_16E4 - *)
	.word w_gt_R
	.word w_OVER
	.word w_C_store
	.word w_DUP
	.word w_1_plus
	.word w_R_gt
	.word w_1
	.word w_dash
	.word w_CMOVE
	.word w_BRANCH
	.word .loword(t_16E8 - *)
t_16E4:
	.word w_DROP
	.word w_DROP
t_16E8:
	.word w_EXIT
n_ERASE:
	.byte $85,"ERAS",'E'|$80
	.word n_FILL
w_ERASE:
	.word DOCOL
	.word w_0
	.word w_FILL
	.word w_EXIT
n_BLANK:
	.byte $85,"BLAN",'K'|$80
	.word n_ERASE
w_BLANK:
	.word DOCOL
	.word w_BL
	.word w_FILL
	.word w_EXIT
n_dot_VERSION:
	.byte $88,".VERSIO",'N'|$80
	.word n_BLANK
w_dot_VERSION:
	.word DOCOL
	.word w_paren_dot_quote_end
	.byte 28,$D6,$E5,$F2,$F3,$E9,$EF,$EE,$A0,$B0,$B7,$AE,$B0,$B0,$B0,$A0,$EF,$E6,$A0,$B1,$B1,$AD,$CA,$C1,$CE,$AD,$B8,$B8,$AE ; Version 07.000 of 11-JAN-88.
	.word w_CR
	.word w_EXIT
n_HOLD:
	.byte $84,"HOL",'D'|$80
	.word n_dot_VERSION
w_HOLD:
	.word DOCOL
	.word w_1__2
	.word w_HLD
	.word w_plus_store
	.word w_HLD
	.word w_at
	.word w_C_store
	.word w_EXIT
n_PAD:
	.byte $83,"PA",'D'|$80
	.word n_HOLD
w_PAD:
	.word DOCOL
	.word w_HERE
	.word w_CLIT
	.byte $44
	.word w_plus
	.word w_EXIT
n_paren_WORD_end:
	.byte $86,"(WORD",')'|$80
	.word n_PAD
w_paren_WORD_end:
	.word DOCOL
	.word w_BLK
	.word w_at
	.word w_0BRANCH
	.word .loword(t_177F - *)
	.word w_BLK
	.word w_at
	.word w_BLOCK
	.word w_BRANCH
	.word .loword(t_1783 - *)
t_177F:
	.word w_TIB
	.word w_at
t_1783:
	.word w_gt_IN
	.word w_at
	.word w_plus
	.word w_SWAP
	.word w_ENCLOSE
	.word w_HERE
	.word w_CLIT
	.byte $22
	.word w_BLANK
	.word w_gt_IN
	.word w_plus_store
	.word w_OVER
	.word w_dash
	.word w_gt_R
	.word w_R_at
	.word w_HERE
	.word w_C_store
	.word w_plus
	.word w_HERE
	.word w_1_plus
	.word w_R_gt
	.word w_CMOVE
	.word w_HERE
	.word w_EXIT
n_WORD:
	.byte $84,"WOR",'D'|$80
	.word n_paren_WORD_end
w_WORD:
	.word L0ECB
	.byte $2E                      ; .
n_CONVERT:
	.byte $87,"CONVER",'T'|$80
	.word n_WORD
w_CONVERT:
	.word DOCOL
t_17C8:
	.word w_1_plus
	.word w_DUP
	.word w_gt_R
	.word w_C_at
	.word w_BASE
	.word w_at
	.word w_DIGIT
	.word w_0BRANCH
	.word .loword(t_1804 - *)
	.word w_SWAP
	.word w_BASE
	.word w_at
	.word w_UM_star
	.word w_DROP
	.word w_ROT
	.word w_BASE
	.word w_at
	.word w_UM_star
	.word w_D_plus
	.word w_DPL
	.word w_at
	.word w_1_plus
	.word w_0BRANCH
	.word .loword(t_17FE - *)
	.word w_1
	.word w_DPL
	.word w_plus_store
t_17FE:
	.word w_R_gt
	.word w_BRANCH
	.word .loword(t_17C8 - *)
t_1804:
	.word w_R_gt
	.word w_EXIT
n_paren_NUMBER_end:
	.byte $88,"(NUMBER",')'|$80
	.word n_CONVERT
w_paren_NUMBER_end:
	.word DOCOL
	.word w_0
	.word w_0
	.word w_ROT
	.word w_DUP
	.word w_1_plus
	.word w_C_at
	.word w_CLIT
	.byte $2D
	.word w_eq
	.word w_NEGATE
	.word w_DUP
	.word w_gt_R
	.word w_plus
	.word w_1__2
t_1830:
	.word w_DPL
	.word w_store
	.word w_CONVERT
	.word w_DUP
	.word w_C_at
	.word w_BL
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_1855 - *)
	.word w_DUP
	.word w_C_at
	.word w_CLIT
	.byte $2E
	.word w_dash
	.word w_0
	.word w_q_ERROR
	.word w_0
	.word w_BRANCH
	.word .loword(t_1830 - *)
t_1855:
	.word w_DROP
	.word w_R_gt
	.word w_0BRANCH
	.word .loword(t_185F - *)
	.word w_DNEGATE
t_185F:
	.word w_EXIT
n_NUMBER:
	.byte $86,"NUMBE",'R'|$80
	.word n_paren_NUMBER_end
w_NUMBER:
	.word L0ECB
	.byte $30                      ; 0
n_FIND:
	.byte $85,"-FIN",'D'|$80
	.word n_NUMBER
w_FIND:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_CONTEXT
	.word w_at
	.word w_at
	.word w_paren_FIND_end
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_1893 - *)
	.word w_DROP
	.word w_HERE
	.word w_LATEST
	.word w_paren_FIND_end
t_1893:
	.word w_EXIT
n_MARKERROR:
	.byte $89,"MARKERRO",'R'|$80
	.word n_FIND
w_MARKERROR:
	.word DOCOL
	.word w_BLK
	.word w_at
	.word w_ERRBLK
	.word w_store
	.word w_gt_IN
	.word w_at
	.word w_ERR_gt_IN
	.word w_store
	.word w_EXIT
n_paren_ERROR_end:
	.byte $87,"(ERROR",')'|$80
	.word n_MARKERROR
w_paren_ERROR_end:
	.word DOCOL
	.word w_WARNING
	.word w_at
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_18CD - *)
	.word w_ABORT
t_18CD:
	.word w_HERE
	.word w_COUNT
	.word w_TYPE
	.word w_paren_dot_quote_end
	.byte 3," ? "
	.word w_MESSAGE
	.word w_SP_store
	.word w_MARKERROR
	.word w_DROP
	.word w_0
	.word w_WARM
	.word w_EXIT
n_ERROR:
	.byte $85,"ERRO",'R'|$80
	.word n_paren_ERROR_end
w_ERROR:
	.word L0ECB
	.byte $2C                      ; ,
n_ID_dot:
	.byte $83,"ID",'.'|$80
	.word n_ERROR
w_ID_dot:
	.word DOCOL
	.word w_PAD
	.word w_CLIT
	.byte $20
	.word w_CLIT
	.byte $5F
	.word w_FILL
	.word w_DUP
	.word w_gt_BODY
	.word w_LFA
	.word w_OVER
	.word w_dash
	.word w_PAD
	.word w_SWAP
	.word w_CMOVE
	.word w_PAD
	.word w_COUNT
	.word w_CLIT
	.byte $1F
	.word w_AND
	.word w_TYPE
	.word w_SPACE
	.word w_EXIT
n_CREATE:
	.byte $86,"CREAT",'E'|$80
	.word n_ID_dot
w_CREATE:
	.word DOCOL
	.word w_MEMTOP
	.word w_HERE
	.word w_CLIT
	.byte $A0
	.word w_plus
	.word w_U_lt
	.word w_2
	.word w_q_ERROR
	.word w_FIND
	.word w_0BRANCH
	.word .loword(t_196C - *)
	.word w_DROP
	.word w_WARNING
	.word w_at
	.word w_1__2
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_1957 - *)
	.word w_DROP
	.word w_BRANCH
	.word .loword(t_196C - *)
t_1957:
	.word w_NFA
	.word w_ID_dot
	.word w_paren_dot_quote_end
	.byte 14,"isn't unique. "
t_196C:
	.word w_HERE
	.word w_DUP
	.word w_C_at
	.word w_DUP
	.word w_0_eq
	.word w_CLIT
	.byte $09
	.word w_q_ERROR
	.word w_WIDTH
	.word w_at
	.word w_MIN
	.word w_1_plus
	.word w_ALLOT
	.word w_DP
	.word w_C_at
	.word w_CLIT
	.byte $FD
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_1996 - *)
	.word w_BL
	.word w_C_comma
t_1996:
	.word w_DUP
	.word w_CLIT
	.byte $80
	.word w_TOGGLE
	.word w_HERE
	.word w_1
	.word w_dash
	.word w_CLIT
	.byte $80
	.word w_TOGGLE
	.word w_LATEST
	.word w_comma
	.word w_CURRENT
	.word w_at
	.word w_store
	.word w_LIT
	.word $0E92
	.word w_comma
	.word w_EXIT
n_lbrack_COMPILE_rbrack:
	.byte $C9,"[COMPILE",']'|$80
	.word n_CREATE
w_lbrack_COMPILE_rbrack:
	.word DOCOL
	.word w_FIND
	.word w_0_eq
	.word w_0
	.word w_q_ERROR
	.word w_DROP
	.word w_CFA
	.word w_comma
	.word w_EXIT
n_LITERAL:
	.byte $C7,"LITERA",'L'|$80
	.word n_lbrack_COMPILE_rbrack
w_LITERAL:
	.word DOCOL
	.word w_STATE
	.word w_at
	.word w_0BRANCH
	.word .loword(t_1A08 - *)
	.word w_DUP
	.word w_LIT
	.word $0100
	.word w_U_lt
	.word w_0BRANCH
	.word .loword(t_1A02 - *)
	.word w_COMPILE
	.word w_CLIT
	.word w_C_comma
	.word w_BRANCH
	.word .loword(t_1A08 - *)
t_1A02:
	.word w_COMPILE
	.word w_LIT
	.word w_comma
t_1A08:
	.word w_EXIT
n_DLITERAL:
	.byte $C8,"DLITERA",'L'|$80
	.word n_LITERAL
w_DLITERAL:
	.word DOCOL
	.word w_STATE
	.word w_at
	.word w_0BRANCH
	.word .loword(t_1A25 - *)
	.word w_SWAP
	.word w_LITERAL
	.word w_LITERAL
t_1A25:
	.word w_EXIT
n_q_STACK:
	.byte $86,"?STAC",'K'|$80
	.word n_DLITERAL
w_q_STACK:
	.word DOCOL
	.word w_TOS
	.word w_at
	.word w_2
	.word w_dash
	.word w_SP_at
	.word w_U_lt
	.word w_0BRANCH
	.word .loword(t_1A5D - *)
	.word w_SP_store
	.word w_paren_dot_quote_end
	.byte 14,"? Stack empty."
	.word w_MARKERROR
	.word w_DROP
	.word w_0
	.word w_WARM
t_1A5D:
	.word w_SP_at
	.word w_BOS
	.word w_at
	.word w_U_lt
	.word w_0BRANCH
	.word .loword(t_1A83 - *)
	.word w_SP_store
	.word w_paren_dot_quote_end
	.byte 17,"? Stack overflow."
	.word w_MARKERROR
	.word w_WARM
t_1A83:
	.word w_EXIT
n_INTERPRET:
	.byte $89,"INTERPRE",'T'|$80
	.word n_q_STACK
w_INTERPRET:
	.word DOCOL
t_1A93:
	.word w_FIND
	.word w_0BRANCH
	.word .loword(t_1AB5 - *)
	.word w_STATE
	.word w_at
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_1AAB - *)
	.word w_CFA
	.word w_comma
	.word w_BRANCH
	.word .loword(t_1AAF - *)
t_1AAB:
	.word w_CFA
	.word w_EXECUTE
t_1AAF:
	.word w_q_STACK
	.word w_BRANCH
	.word .loword(t_1A93 - *)
t_1AB5:
	.word w_HERE
	.word w_NUMBER
	.word w_DPL
	.word w_at
	.word w_1_plus
	.word w_0BRANCH
	.word .loword(t_1AC9 - *)
	.word w_DLITERAL
	.word w_BRANCH
	.word .loword(t_1ACD - *)
t_1AC9:
	.word w_DROP
	.word w_LITERAL
t_1ACD:
	.word w_q_STACK
	.word w_BRANCH
	.word .loword(t_1A93 - *)
	.word w_EXIT
n_IMMEDIATE:
	.byte $89,"IMMEDIAT",'E'|$80
	.word n_INTERPRET
w_IMMEDIATE:
	.word DOCOL
	.word w_LATEST
	.word w_CLIT
	.byte $40
	.word w_TOGGLE
	.word w_EXIT
n_VOCABULARY:
	.byte $8A,"VOCABULAR",'Y'|$80
	.word n_IMMEDIATE
w_VOCABULARY:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_LIT
	.word $A081
	.word w_comma
	.word w_CURRENT
	.word w_at
	.word w_CFA
	.word w_comma
	.word w_HERE
	.word w_VOC_LINK
	.word w_at
	.word w_comma
	.word w_VOC_LINK
	.word w_store
	.word w_DOES_gt
	.word w_2_plus
	.word w_CONTEXT
	.word w_store
	.word w_EXIT
n_FORTH:
	.byte $C5,"FORT",'H'|$80
	.word n_VOCABULARY
w_FORTH:
	.word L1490
	.byte $19,$1B,$81,$A0,$FB,$93,$00,$00 ; ... {...
n_DEFINITIONS:
	.byte $8B,"DEFINITION",'S'|$80
	.word n_FORTH
w_DEFINITIONS:
	.word DOCOL
	.word w_CONTEXT
	.word w_at
	.word w_CURRENT
	.word w_store
	.word w_EXIT
n_paren:
	.byte $C1,'('|$80
	.word n_DEFINITIONS
w_paren:
	.word DOCOL
	.word w_CLIT
	.byte $29
	.word w_WORD
	.word w_DROP
	.word w_EXIT
n_QUIT:
	.byte $84,"QUI",'T'|$80
	.word n_paren
w_QUIT:
	.word L0ECB
	.byte $1C                      ; .
n_paren_QUIT_end:
	.byte $86,"(QUIT",')'|$80
	.word n_QUIT
w_paren_QUIT_end:
	.word DOCOL
	.word w_0
	.word w_BLK
	.word w_store
	.word w_lbrack
t_1B79:
	.word w_RP_store
	.word w_CR
	.word w_QUERY
	.word w_INTERPRET
	.word w_STATE
	.word w_at
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_1B92 - *)
	.word w_paren_dot_quote_end
	.byte 4," Ok."
t_1B92:
	.word w_BRANCH
	.word .loword(t_1B79 - *)
	.word w_EXIT
n_ABORT_LOAD_BLK:
	.byte $8E,"ABORT-LOAD-BL",'K'|$80
	.word n_paren_QUIT_end
w_ABORT_LOAD_BLK:
	.word DOVAR
	.byte $04,$00                  ; ..
n_paren_ABORT_end:
	.byte $87,"(ABORT",')'|$80
	.word n_ABORT_LOAD_BLK
w_paren_ABORT_end:
	.word DOCOL
	.word w_SP_store
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 32,"ProDOS Forth Development System."
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 34,"Copyright (C) 1985 by Don Hopkins."
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 20,"All rights reserved."
	.word w_CR
	.word w_dot_VERSION
	.word w_FORTH
	.word w_DEFINITIONS
	.word w_BLOCK_FILE
	.word w_C_at
	.word w_0BRANCH
	.word .loword(t_1C3E - *)
	.word w_lbrack
	.word w_ABORT_LOAD_BLK
	.word w_at
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_1C3E - *)
	.word w_LOAD
t_1C3E:
	.word w_WARM
	.word w_BRANCH
	.word .loword(t_1C3E - *)
	.word w_EXIT
n_COLD:
	.byte $84,"COL",'D'|$80
	.word n_paren_ABORT_end
w_COLD:
	.word L0ECB
	.byte $26                      ; &
n_WARM:
	.byte $84,"WAR",'M'|$80
	.word n_COLD
w_WARM:
	.word L0ECB
	.byte $24                      ; $
n_ABORT:
	.byte $85,"ABOR",'T'|$80
	.word n_WARM
w_ABORT:
	.word L0ECB
	.byte $2A                      ; *
n_paren_COLD_end:
	.byte $86,"(COLD",')'|$80
	.word n_ABORT
w_paren_COLD_end:
	.word DOCOL
	.word w_RP_store
	.word w_SP_store
	.word w_LIT
	.word $BF58
	.word w_1
	.word w_OVER
	.word w_C_store
	.word w_1_plus
	.word w_CLIT
	.byte $17
	.word w_ERASE
	.word w_DECIMAL
	.word w_0
	.word w_LEVEL
	.word w_C_store
	.word w_0
	.word w_CLOSE
	.word w_0
	.word w_BLOCK_FILE
	.word w_store
	.word w_DROP
	.word w_EMPTY_BUFFERS
	.word w_BLOCK_FILE_NAME
	.word w_C_at
	.word w_0BRANCH
	.word .loword(t_1CB1 - *)
	.word w_BLOCK_FILE_NAME
	.word w_BOPEN
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_1CB1 - *)
	.word w_BLOCK_FILE
	.word w_C_store
t_1CB1:
	.word w_ABORT
	.word w_EXIT
n_paren_WARM_end:
	.byte $86,"(WARM",')'|$80
	.word n_paren_COLD_end
w_paren_WARM_end:
	.word DOCOL
	.word w_RP_store
	.word w_SP_store
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 11,"Warm start."
	.word w_QUIT
	.word w_EXIT
L1CD8:
	ldy L104C
	lda ($10),y
	sta W
	iny
	lda ($10),y
	ldy #$00
	sta $0F
	jmp $000D

n_S_gt_D:
	.byte $84,"S->",'D'|$80
	.word n_paren_WARM_end
w_S_gt_D:
	.word DOCOL
	.word w_DUP
	.word w_0_lt
	.word w_EXIT
n_plus__2:
	.byte $82,"+",'-'|$80
	.word n_S_gt_D
w_plus__2:
	.word DOCOL
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_1D07 - *)
	.word w_NEGATE
t_1D07:
	.word w_EXIT
n_D_plus__2:
	.byte $83,"D+",'-'|$80
	.word n_plus__2
w_D_plus__2:
	.word DOCOL
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_1D19 - *)
	.word w_DNEGATE
t_1D19:
	.word w_EXIT
n_ABS:
	.byte $83,"AB",'S'|$80
	.word n_D_plus__2
w_ABS:
	.word DOCOL
	.word w_DUP
	.word w_plus__2
	.word w_EXIT
n_DABS:
	.byte $84,"DAB",'S'|$80
	.word n_ABS
w_DABS:
	.word DOCOL
	.word w_DUP
	.word w_D_plus__2
	.word w_EXIT
n_MIN:
	.byte $83,"MI",'N'|$80
	.word n_DABS
w_MIN:
	.word DOCOL
	.word w_OVER
	.word w_OVER
	.word w_gt
	.word w_0BRANCH
	.word .loword(t_1D4C - *)
	.word w_SWAP
t_1D4C:
	.word w_DROP
	.word w_EXIT
n_MAX:
	.byte $83,"MA",'X'|$80
	.word n_MIN
w_MAX:
	.word DOCOL
	.word w_OVER
	.word w_OVER
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_1D64 - *)
	.word w_SWAP
t_1D64:
	.word w_DROP
	.word w_EXIT
n_M_star:
	.byte $82,"M",'*'|$80
	.word n_MAX
w_M_star:
	.word DOCOL
	.word w_OVER
	.word w_OVER
	.word w_XOR
	.word w_gt_R
	.word w_ABS
	.word w_SWAP
	.word w_ABS
	.word w_UM_star
	.word w_R_gt
	.word w_D_plus__2
	.word w_EXIT
n_M_slash:
	.byte $82,"M",'/'|$80
	.word n_M_star
w_M_slash:
	.word DOCOL
	.word w_OVER
	.word w_gt_R
	.word w_gt_R
	.word w_DABS
	.word w_R_at
	.word w_ABS
	.word w_UM_slash
	.word w_R_gt
	.word w_R_gt
	.word w_OVER
	.word w_gt_R
	.word w_XOR
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_1DC6 - *)
	.word w_OVER
	.word w_0BRANCH
	.word .loword(t_1DC4 - *)
	.word w_NEGATE
	.word w_1
	.word w_dash
	.word w_SWAP
	.word w_NEGATE
	.word w_R_at
	.word w_plus
	.word w_SWAP
	.word w_BRANCH
	.word .loword(t_1DC6 - *)
t_1DC4:
	.word w_NEGATE
t_1DC6:
	.word w_R_gt
	.word w_DROP
	.word w_EXIT
n_star:
	.byte $81,'*'|$80
	.word n_M_slash
w_star:
	.word DOCOL
	.word w_M_star
	.word w_DROP
	.word w_EXIT
n_slash_MOD:
	.byte $84,"/MO",'D'|$80
	.word n_star
w_slash_MOD:
	.word DOCOL
	.word w_gt_R
	.word w_S_gt_D
	.word w_R_gt
	.word w_M_slash
	.word w_EXIT
n_slash:
	.byte $81,'/'|$80
	.word n_slash_MOD
w_slash:
	.word DOCOL
	.word w_slash_MOD
	.word w_SWAP
	.word w_DROP
	.word w_EXIT
	.byte $00                      ; .
n_MOD:
	.byte $83,"MO",'D'|$80
	.word n_slash
w_MOD:
	.word DOCOL
	.word w_slash_MOD
	.word w_DROP
	.word w_EXIT
n_star_slash_MOD:
	.byte $85,"*/MO",'D'|$80
	.word n_MOD
w_star_slash_MOD:
	.word DOCOL
	.word w_gt_R
	.word w_M_star
	.word w_R_gt
	.word w_M_slash
	.word w_EXIT
n_star_slash:
	.byte $82,"*",'/'|$80
	.word n_star_slash_MOD
w_star_slash:
	.word DOCOL
	.word w_star_slash_MOD
	.word w_SWAP
	.word w_DROP
	.word w_EXIT
n_M_slash_MOD:
	.byte $85,"M/MO",'D'|$80
	.word n_star_slash
w_M_slash_MOD:
	.word DOCOL
	.word w_gt_R
	.word w_0
	.word w_R_at
	.word w_UM_slash
	.word w_R_gt
	.word w_SWAP
	.word w_gt_R
	.word w_UM_slash
	.word w_R_gt
	.word w_EXIT
n_USE:
	.byte $83,"US",'E'|$80
	.word n_M_slash_MOD
w_USE:
	.word DOVAR
	.byte $F8,$A9                  ; x)
n_PREV:
	.byte $84,"PRE",'V'|$80
	.word n_USE
w_PREV:
	.word DOVAR
	.byte $F4,$A5                  ; t%
n_plus_BUF:
	.byte $84,"+BU",'F'|$80
	.word n_PREV
w_plus_BUF:
	.word DOCOL
	.word w_B_slash_BUF
	.word w_CLIT
	.byte $04
	.word w_plus
	.word w_plus
	.word w_DUP
	.word w_LIMIT
	.word w_at
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_1E82 - *)
	.word w_DROP
	.word w_FIRST
	.word w_at
t_1E82:
	.word w_DUP
	.word w_PREV
	.word w_at
	.word w_eq
	.word w_0_eq
	.word w_EXIT
n_UPDATE:
	.byte $86,"UPDAT",'E'|$80
	.word n_plus_BUF
w_UPDATE:
	.word DOCOL
	.word w_PREV
	.word w_at
	.word w_at
	.word w_DUP
	.word w_LIT
	.word $7FFF
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_1EB1 - *)
	.word w_LIT
	.word $8000
	.word w_OR
t_1EB1:
	.word w_PREV
	.word w_at
	.word w_store
	.word w_EXIT
n_SAVE_BUFFERS:
	.byte $8C,"SAVE-BUFFER",'S'|$80
	.word n_UPDATE
w_SAVE_BUFFERS:
	.word DOCOL
	.word w_PREV
	.word w_at
t_1ECE:
	.word w_DUP
	.word w_at
	.word w_LIT
	.word $8000
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_1EF6 - *)
	.word w_DUP
	.word w_2_plus
	.word w_OVER
	.word w_DUP
	.word w_at
	.word w_LIT
	.word $7FFF
	.word w_AND
	.word w_DUP
	.word w_ROT
	.word w_store
	.word w_0
	.word w_R_slash_W
t_1EF6:
	.word w_plus_BUF
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_1ECE - *)
	.word w_DROP
	.word w_EXIT
n_EMPTY_BUFFERS:
	.byte $8D,"EMPTY-BUFFER",'S'|$80
	.word n_SAVE_BUFFERS
w_EMPTY_BUFFERS:
	.word DOCOL
	.word w_FIRST
	.word w_at
	.word w_LIMIT
	.word w_at
	.word w_OVER
	.word w_dash
	.word w_ERASE
	.word w_PREV
	.word w_at
t_1F26:
	.word w_LIT
	.word $7FFF
	.word w_OVER
	.word w_store
	.word w_plus_BUF
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_1F26 - *)
	.word w_DROP
	.word w_EXIT
n_FLUSH:
	.byte $85,"FLUS",'H'|$80
	.word n_EMPTY_BUFFERS
w_FLUSH:
	.word DOCOL
	.word w_SAVE_BUFFERS
	.word w_EMPTY_BUFFERS
	.word w_EXIT
n_BUFFER:
	.byte $86,"BUFFE",'R'|$80
	.word n_FLUSH
w_BUFFER:
	.word DOCOL
	.word w_USE
	.word w_at
	.word w_DUP
	.word w_gt_R
t_1F5D:
	.word w_plus_BUF
	.word w_0BRANCH
	.word .loword(t_1F5D - *)
	.word w_USE
	.word w_store
	.word w_R_at
	.word w_at
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_1F83 - *)
	.word w_R_at
	.word w_2_plus
	.word w_R_at
	.word w_at
	.word w_LIT
	.word $7FFF
	.word w_AND
	.word w_0
	.word w_R_slash_W
t_1F83:
	.word w_R_at
	.word w_store
	.word w_R_at
	.word w_PREV
	.word w_store
	.word w_R_gt
	.word w_2_plus
	.word w_EXIT
n_BLOCK:
	.byte $85,"BLOC",'K'|$80
	.word n_BUFFER
w_BLOCK:
	.word DOCOL
	.word w_OFFSET
	.word w_at
	.word w_plus
	.word w_gt_R
	.word w_PREV
	.word w_at
	.word w_DUP
	.word w_at
	.word w_R_at
	.word w_dash
	.word w_DUP
	.word w_plus
	.word w_0BRANCH
	.word .loword(t_1FEB - *)
t_1FB9:
	.word w_plus_BUF
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_1FD3 - *)
	.word w_DROP
	.word w_R_at
	.word w_BUFFER
	.word w_DUP
	.word w_R_at
	.word w_1
	.word w_R_slash_W
	.word w_2
	.word w_dash
t_1FD3:
	.word w_DUP
	.word w_at
	.word w_R_at
	.word w_dash
	.word w_DUP
	.word w_plus
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_1FB9 - *)
	.word w_DUP
	.word w_PREV
	.word w_store
t_1FEB:
	.word w_R_gt
	.word w_DROP
	.word w_2_plus
	.word w_EXIT
	.byte $D2,$C1,$C3,$8D,$D1,$D5,$C9,$D4 ; RAC.QUIT
	.byte $B1,$A0,$C4,$C1,$A0      ; 1 DA 
L2000:
	.byte "..... .... . ... .. ........ ...                                "
	.res 16, $20
	.byte "[Forth]................... ....... .. .......                   "
	.res 16, $20
	.byte "save-system ...........                                         "
	.res 16, $20
	.byte "........ ...  .."
L2100:
	.byte "..... ....... .... ..... .................                      "
	.byte "... .................. ...................... .................."
	.byte "..                                                              "
	.res 40, $20
	.byte "..... .... . ... .. ...."
L2200:
	.byte ".... ...                                                ..... .."
	.byte ". ....... .....................                                 "
	.byte "        ... ....................                                "
	.res 24, $20
	.byte "... .................. ................."
L2300:
	.byte "..... ..................                                        "
	.res 56, $20
	.byte ". .......... .. .......... .. ........ ....... ....... .        "
	.res 72, $20
L2400:
	.res 24, $20
	.byte ".... .. .. ..... ..... .. . ... ... ......... ... ........ .. .."
	.byte " ...            ... ......... .. ... .........                  "
	.res 104, $20
L2500:
	.byte "   ..... ... ....... ... ... ......... .. .... .. ... ......... "
	.byte " .. ... ....    .. ....... ....... ... ..... ..... .. ...... ..."
	.byte " ..... ... ...  . ..... ..      .... ... .... ...... .......    "
	.res 64, $20
L2600:
	.res 72, $20
	.byte ".. ... ... ....... ............ ... .............               "
	.res 88, $20
	.byte $E2,$F2,$E9,$EC,$EC,$E9,$E7,$AE ; brillig.
	.byte $F5,$ED,$E4,$AE,$E5,$E4,$F5,$BA ; umd.edu:
	.byte $D2,$CD,$C1,$C9,$CC,$A0,$A0,$D4 ; RMAIL  T
	.byte $EF,$F0,$A0,$A0,$B2,$B0,$B8,$AF ; op  208/
L2700:
	.byte $B2,$B0,$B8,$A0,$DB,$B2,$B3,$B5 ; 208 [235
	.byte $A0,$CC,$E9,$EE,$E5,$F3,$DD,$AC ;  Lines],
	.byte $F5,$EE,$F3,$E5,$E5,$EE,$A0,$A0 ; unseen  
	.byte $B5,$BA,$B1,$B9,$F0,$ED,$A0,$B0 ; 5:19pm 0
	.byte $AE,$B7,$B6,$DB,$B3,$DD,$A0,$A0 ; .76[3]  
	.byte $A0,$A0,$A0,$A0,$A0,$A0,$A0,$A0 ;         
	.byte "Wrote /u/don/rmail/RMAIL                                        "
	.res 16, $20
n_UAREA__2:
	.byte $85,"UARE",'A'|$80
	.word n_plus_ORIGIN
w_UAREA__2:
	.word DOUSER
	.byte $02                      ; .
n_TOS__2:
	.byte $83,"TO",'S'|$80
	.word n_UAREA
w_TOS__2:
	.word DOUSER
	.byte $04                      ; .
n_BOS__2:
	.byte $83,"BO",'S'|$80
	.word n_TOS
w_BOS__2:
	.word DOUSER
	.byte $06                      ; .
n_S0__2:
	.byte $82,"S",'0'|$80
	.word n_BOS
w_S0__2:
	.word DOUSER
	.byte $08                      ; .
n_TIB__2:
	.byte $83,"TI",'B'|$80
	.word n_S0
w_TIB__2:
	.word DOUSER
	.byte $0A                      ; .
n_WIDTH__2:
	.byte $85,"WIDT",'H'|$80
	.word n_TIB
w_WIDTH__2:
	.word DOUSER
	.byte $0C                      ; .
n_WARNING__2:
	.byte $87,"WARNIN",'G'|$80
	.word n_WIDTH
w_WARNING__2:
	.word DOUSER
	.byte $0E                      ; .
n_lt_KEY_gt__2:
	.byte $85,"<KEY",'>'|$80
	.word n_WARNING
w_lt_KEY_gt__2:
	.word DOUSER
	.byte $10                      ; .
n_lt_ESCKEY_gt__2:
	.byte $88,"<ESCKEY",'>'|$80
	.word n_lt_KEY_gt
w_lt_ESCKEY_gt__2:
	.word DOUSER
	.byte $12                      ; .
n_lt_EMIT_gt__2:
	.byte $86,"<EMIT",'>'|$80
	.word n_lt_ESCKEY_gt
w_lt_EMIT_gt__2:
	.word DOUSER
	.byte $14                      ; .
n_lt_q_TERMINAL_gt__2:
	.byte $8B,"<?TERMINAL",'>'|$80
	.word n_lt_EMIT_gt
w_lt_q_TERMINAL_gt__2:
	.word DOUSER
	.byte $16,$84,$3C,$43,$52      ; ..<CR

	.org $4000

	.byte $AD,$FE                  ; -~
n_paren_LINE_end:
	.byte $86,"(LINE",')'|$80
	.word n_BLOCK
w_paren_LINE_end:
	.word DOCOL
	.word w_gt_R
	.word w_C_slash_L
	.word w_B_slash_BUF
	.word w_star_slash_MOD
	.word w_R_gt
	.word w_B_slash_SCR
	.word w_star
	.word w_plus
	.word w_BLOCK
	.word w_plus
	.word w_C_slash_L
	.word w_EXIT
n_dot_LINE:
	.byte $85,".LIN",'E'|$80
	.word n_paren_LINE_end
w_dot_LINE:
	.word DOCOL
	.word w_paren_LINE_end
	.word w_TRAILING
	.word w_TYPE
	.word w_EXIT
n_MESSAGE:
	.byte $87,"MESSAG",'E'|$80
	.word n_dot_LINE
w_MESSAGE:
	.word DOCOL
	.word w_WARNING
	.word w_at
	.word w_0BRANCH
	.word .loword(t_4056 - *)
	.word w_CLIT
	.byte $18
	.word w_slash_MOD
	.word w_dot_LINE
	.word w_BRANCH
	.word .loword(t_4061 - *)
t_4056:
	.word w_paren_dot_quote_end
	.byte 6,$A0,$CD,$F3,$E7,$A0,$A3 ;  Msg #
	.word w_dot
t_4061:
	.word w_EXIT
n_LOAD:
	.byte $84,"LOA",'D'|$80
	.word n_MESSAGE
w_LOAD:
	.word DOCOL
	.word w_BLK
	.word w_at
	.word w_gt_R
	.word w_gt_IN
	.word w_at
	.word w_gt_R
	.word w_0
	.word w_gt_IN
	.word w_store
	.word w_B_slash_SCR
	.word w_star
	.word w_BLK
	.word w_store
	.word w_INTERPRET
	.word w_R_gt
	.word w_gt_IN
	.word w_store
	.word w_R_gt
	.word w_BLK
	.word w_store
	.word w_EXIT
n_gt__2:
	.byte $C3,"--",'>'|$80
	.word n_LOAD
w_gt__2:
	.word DOCOL
	.word w_q_LOADING
	.word w_0
	.word w_gt_IN
	.word w_store
	.word w_B_slash_SCR
	.word w_BLK
	.word w_at
	.word w_OVER
	.word w_MOD
	.word w_dash
	.word w_BLK
	.word w_plus_store
	.word w_EXIT
n_paren_EMIT_end:
	.byte $86,"(EMIT",')'|$80
	.word n_gt__2
w_paren_EMIT_end:
	.word L40C3
L40C3:
	tya
	sec
	ldy L10CF
	adc ($10),y
	sta ($10),y
	iny
	lda #$00
	adc ($10),y
	sta ($10),y
	lda $00,x
	stx $12
	ora #$80
	jsr $FDED
	ldx $12
	jmp L09B2

n_paren_KEY_end:
	.byte $85,"(KEY",')'|$80
	.word n_paren_EMIT_end
w_paren_KEY_end:
	.word L40EB
L40EB:
	stx $12
	jsr $FD0C
	and #$7F
	ldx $12
	jmp L0C1C

n_paren_ESCKEY_end:
	.byte $88,"(ESCKEY",')'|$80
	.word n_paren_KEY_end
w_paren_ESCKEY_end:
	.word L4104
L4104:
	stx $12
	jsr $FD35
	and #$7F
	ldx $12
	jmp L0C1C

n_paren_q_TERMINAL_end:
	.byte $8B,"(?TERMINAL",')'|$80
	.word n_paren_ESCKEY_end
w_paren_q_TERMINAL_end:
	.word L4120
L4120:
	lda #$00
	bit $C000
	bpl L412D
	bit $C010
	jmp L0EE4

L412D:
	jmp L0EE8

n_paren_CR_end:
	.byte $84,"(CR",')'|$80
	.word n_paren_q_TERMINAL_end
w_paren_CR_end:
	.word L4139
L4139:
	lda #$8D
	jsr $FDED
	jmp L089B

n_PRODOS:
	.byte $86,"PRODO",'S'|$80
	.word n_paren_CR_end
w_PRODOS:
	.word L1490
	.byte $19,$1B,$81,$A0,$1A,$71,$31,$1B ; ... .q1.
n_MLI:
	.byte $83,"ML",'I'|$80
	.word $1B2D
w_MLI:
	.word L415C
L415C:
	lda $00,x
	sta L4166
	sty $01,x
	jsr $BF00
L4166:
	.byte $CB,$6E,$41              ; KnA
	sta $00,x
	jmp L089B

L416E:
	.byte $04                      ; .
L416F:
	.byte $02                      ; .
L4170:
	.byte $00,$40,$0B,$54,$00,$20,$00,$00 ; .@.T. ..
	.byte $00,$00,$00,$00,$00,$00,$00,$00 ; ........
	.byte $41,$52,$41,$CD,$54,$41  ; ARAMTA
w_noname_4186:
	.byte $37,$0E,$81,$08,$6E,$41,$D7,$0C ; 7...nAW.
	.byte $50,$0C                  ; P.
n_PARAM_store:
	.byte $86,"PARAM",'!'|$80
	.word $417E
w_PARAM_store:
	.word DOCOL
	.word w_noname_4186
	.word w_store
	.word w_EXIT
n_PARAMC_store:
	.byte $87,"PARAMC",'!'|$80
	.word n_PARAM_store
w_PARAMC_store:
	.word DOCOL
	.word w_noname_4186
	.word w_C_store
	.word w_EXIT
n_PARAM_at:
	.byte $86,"PARAM",'@'|$80
	.word n_PARAMC_store
w_PARAM_at:
	.word DOCOL
	.word w_noname_4186
	.word w_at
	.word w_EXIT
n_PARAMC_at:
	.byte $87,"PARAMC",'@'|$80
	.word n_PARAM_at
w_PARAMC_at:
	.word DOCOL
	.word w_noname_4186
	.word w_C_at
	.word w_EXIT
n_LEVEL:
	.byte $85,"LEVE",'L'|$80
	.word n_PARAMC_at
w_LEVEL:
	.word DOCON
	.word $BF94
n_SET_PREFIX:
	.byte $8A,"SET-PREFI",'X'|$80
	.word n_LEVEL
w_SET_PREFIX:
	.word DOCOL
	.word w_1
	.word w_PARAM_store
	.word w_1
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $C6
	.word w_MLI
	.word w_EXIT
n_GET_PREFIX:
	.byte $8A,"GET-PREFI",'X'|$80
	.word n_SET_PREFIX
w_GET_PREFIX:
	.word DOCOL
	.word w_1
	.word w_PARAM_store
	.word w_1
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $C7
	.word w_MLI
	.word w_EXIT
n_OPEN:
	.byte $84,"OPE",'N'|$80
	.word n_GET_PREFIX
w_OPEN:
	.word DOCOL
	.word w_3
	.word w_PARAM_store
	.word w_1
	.word w_PARAM_store
	.word w_3
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $C8
	.word w_MLI
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_424D - *)
	.word w_CLIT
	.byte $05
	.word w_PARAMC_at
	.word w_SWAP
t_424D:
	.word w_EXIT
n_READ:
	.byte $84,"REA",'D'|$80
	.word n_OPEN
w_READ:
	.word DOCOL
	.word w_CLIT
	.byte $04
	.word w_PARAM_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $04
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $CA
	.word w_MLI
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4280 - *)
	.word w_CLIT
	.byte $06
	.word w_PARAM_at
	.word w_SWAP
t_4280:
	.word w_EXIT
n_WRITE:
	.byte $85,"WRIT",'E'|$80
	.word n_READ
w_WRITE:
	.word DOCOL
	.word w_CLIT
	.byte $04
	.word w_PARAM_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $04
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $CB
	.word w_MLI
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_42B4 - *)
	.word w_CLIT
	.byte $06
	.word w_PARAM_at
	.word w_SWAP
t_42B4:
	.word w_EXIT
n_CLOSE:
	.byte $85,"CLOS",'E'|$80
	.word n_WRITE
w_CLOSE:
	.word DOCOL
	.word w_1
	.word w_PARAMC_store
	.word w_1
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $CC
	.word w_MLI
	.word w_EXIT
n_FLUSH__2:
	.byte $85,"FLUS",'H'|$80
	.word n_CLOSE
w_FLUSH__2:
	.word DOCOL
	.word w_1
	.word w_PARAMC_store
	.word w_1
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $CD
	.word w_MLI
	.word w_EXIT
n_SET_MARK:
	.byte $88,"SET-MAR",'K'|$80
	.word n_FLUSH__2
w_SET_MARK:
	.word DOCOL
	.word w_CLIT
	.byte $04
	.word w_PARAMC_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $CE
	.word w_MLI
	.word w_EXIT
n_GET_EOF:
	.byte $87,"GET-EO",'F'|$80
	.word n_SET_MARK
w_GET_EOF:
	.word DOCOL
	.word w_1
	.word w_PARAMC_store
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $D1
	.word w_MLI
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4341 - *)
	.word w_2
	.word w_PARAM_at
	.word w_CLIT
	.byte $04
	.word w_PARAMC_at
	.word w_ROT
t_4341:
	.word w_EXIT
n_GET_TIME:
	.byte $88,"GET-TIM",'E'|$80
	.word n_GET_EOF
w_GET_TIME:
	.word DOCOL
	.word w_CLIT
	.byte $82
	.word w_MLI
	.word w_DROP
	.word w_LIT
	.word $BF90
	.word w_at
	.word w_LIT
	.word $BF92
	.word w_at
	.word w_EXIT
	.byte $80,$40,$20,$10,$08,$04,$02,$01 ; .@ .....
n_ALLOC_PAGE:
	.byte $8A,"ALLOC-PAG",'E'|$80
	.word n_GET_TIME
w_ALLOC_PAGE:
	.word DOCOL
	.word w_CLIT
	.byte $08
	.word w_slash_MOD
	.word w_LIT
	.word $BF58
	.word w_plus
	.word w_SWAP
	.word w_LIT
	.word $4365
	.word w_plus
	.word w_C_at
	.word w_OVER
	.word w_C_at
	.word w_OR
	.word w_SWAP
	.word w_C_store
	.word w_EXIT
n_DEALLOC_PAGE:
	.byte $8C,"DEALLOC-PAG",'E'|$80
	.word n_ALLOC_PAGE
w_DEALLOC_PAGE:
	.word DOCOL
	.word w_CLIT
	.byte $08
	.word w_slash_MOD
	.word w_LIT
	.word $BF58
	.word w_plus
	.word w_SWAP
	.word w_LIT
	.word $4365
	.word w_plus
	.word w_C_at
	.word w_CLIT
	.byte $FF
	.word w_XOR
	.word w_OVER
	.word w_C_at
	.word w_AND
	.word w_SWAP
	.word w_C_store
	.word w_EXIT
n_q_ALLOCATED:
	.byte $8A,"?ALLOCATE",'D'|$80
	.word n_DEALLOC_PAGE
w_q_ALLOCATED:
	.word DOCOL
	.word w_DUP
	.word w_CLIT
	.byte $C0
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_4407 - *)
	.word w_CLIT
	.byte $08
	.word w_slash_MOD
	.word w_LIT
	.word $BF58
	.word w_plus
	.word w_C_at
	.word w_SWAP
	.word w_LIT
	.word $4365
	.word w_plus
	.word w_C_at
	.word w_AND
t_4407:
	.word w_0_eq
	.word w_0_eq
	.word w_EXIT
n_FIND_BUFFER:
	.byte $8B,"FIND-BUFFE",'R'|$80
	.word n_q_ALLOCATED
w_FIND_BUFFER:
	.word DOCOL
	.word w_LIMIT
	.word w_1_plus
	.word w_C_at
t_4423:
	.word w_DUP
	.word w_q_ALLOCATED
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_443B - *)
	.word w_LIT
	.word $0100
	.word w_star
	.word w_0
	.word w_1__2
	.word w_BRANCH
	.word .loword(t_4459 - *)
t_443B:
	.word w_CLIT
	.byte $04
	.word w_plus
	.word w_DUP
	.word w_UAREA
	.word w_1_plus
	.word w_C_at
	.word w_eq
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_4459 - *)
	.word w_CLIT
	.byte $56
	.word w_ROT
	.word w_DROP
	.word w_SWAP
t_4459:
	.word w_0BRANCH
	.word .loword(t_4423 - *)
	.word w_EXIT
n_BOPEN:
	.byte $85,"BOPE",'N'|$80
	.word n_FIND_BUFFER
w_BOPEN:
	.word DOCOL
	.word w_FIND_BUFFER
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_4479 - *)
	.word w_SWAP
	.word w_DROP
	.word w_BRANCH
	.word .loword(t_447B - *)
t_4479:
	.word w_OPEN
t_447B:
	.word w_EXIT
n_q_DOSERROR:
	.byte $89,"?DOSERRO",'R'|$80
	.word n_BOPEN
w_q_DOSERROR:
	.word DOCOL
	.word w_MARKERROR
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_44C4 - *)
	.word w_WARNING
	.word w_at
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_449F - *)
	.word w_ABORT
t_449F:
	.word w_paren_dot_quote_end
	.byte 16,"ProDOS error # $"
	.word w_BASE
	.word w_at
	.word w_SWAP
	.word w_HEX
	.word w_dot
	.word w_BASE
	.word w_store
	.word w_CR
	.word w_WARM
t_44C4:
	.word w_EXIT
L44C6:
	ldy #$FF
	nop
	bmi L450E
L44CB:
	dey
	lda $0281,y
	bmi L450E
	cmp #$2F
	bne L44CB
	iny
	sty L4592
	ldx #$00
L44DB:
	lda $0281,y
	sta L45C2,x
	inx
	iny
	cpy $0280
	bne L44DB
	stx L45C1
	ldy #$00
L44ED:
	lda $0281,y
	sta L4593,y
	iny
	cpy L4592
	bne L44ED
	lda #$01
	sta L416E
	lda #$92
	sta L416F
	lda #$45
	sta L4170
	jsr $BF00
	.byte $C6,$6E,$41              ; FnA
L450E:
	lda L080E
	sta $10
	lda L080F
	sta $11
	ldy #$00
L451A:
	lda L080C,y
	sta ($10),y
	iny
	cpy #$40
	bne L451A
	lda #$00
L4526:
	sta ($10),y
	iny
	bne L4526
	lda #$6C
	sta $0D
	lda #$04
	sta $03F2
	lda #$08
	sta $03F3
	jsr $FB6F
	ldy L1058
	lda ($10),y
	sta W
	iny
	lda ($10),y
	sta $0F
	ldy #$00
	jmp $000D

n_BLOCK_FILE_NAME:
	.byte $8F,"BLOCK-FILE-NAM",'E'|$80
	.word n_PRODOS
w_BLOCK_FILE_NAME:
	.word DOVAR
	.byte $0A                      ; .
	.byte "BLOCKS.4TH                      "
n_BOOT_PREFIX:
	.byte $8B,"BOOT-PREFI",'X'|$80
	.word n_BLOCK_FILE_NAME
w_BOOT_PREFIX:
	.word DOVAR
L4592:
	.byte $00                      ; .
L4593:
	.res 32, $20
n_BOOT_FILE:
	.byte $89,"BOOT-FIL",'E'|$80
	.word n_BOOT_PREFIX
w_BOOT_FILE:
	.word DOVAR
L45C1:
	.byte $00                      ; .
L45C2:
	.res 16, $20
n_R_slash_W:
	.byte $83,"R/",'W'|$80
	.word n_BOOT_FILE
w_R_slash_W:
	.word DOCOL
	.word w_BLOCK_FILE
	.word w_at
	.word w_0BRANCH
	.word .loword(t_4618 - *)
	.word w_gt_R
	.word w_BLOCK_FILE
	.word w_at
	.word w_SWAP
	.word w_B_slash_BUF
	.word w_M_star
	.word w_SET_MARK
	.word w_q_DOSERROR
	.word w_BLOCK_FILE
	.word w_at
	.word w_SWAP
	.word w_B_slash_BUF
	.word w_R_gt
	.word w_0BRANCH
	.word .loword(t_4606 - *)
	.word w_READ
	.word w_BRANCH
	.word .loword(t_4610 - *)
t_4606:
	.word w_WRITE
	.word w_q_DOSERROR
	.word w_BLOCK_FILE
	.word w_at
	.word w_FLUSH__2
t_4610:
	.word w_q_DOSERROR
	.word w_DROP
	.word w_BRANCH
	.word .loword(t_4644 - *)
t_4618:
	.word w_paren_dot_quote_end
	.byte 25,"R/W: BLOCK-FILE not open."
	.word w_CR
	.word w_WARNING
	.word w_at
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_4642 - *)
	.word w_ABORT
t_4642:
	.word w_WARM
t_4644:
	.word w_EXIT
n_lbrack_tick_rbrack:
	.byte $C3,"['",']'|$80
	.word n_R_slash_W
w_lbrack_tick_rbrack:
	.word DOCOL
	.word w_tick
	.word w_LITERAL
	.word w_EXIT
n_tick:
	.byte $81,$27|$80
	.word n_lbrack_tick_rbrack
w_tick:
	.word DOCOL
	.word w_FIND
	.word w_0_eq
	.word w_0
	.word w_q_ERROR
	.word w_DROP
	.word w_EXIT
n_BACK:
	.byte $84,"BAC",'K'|$80
	.word n_tick
w_BACK:
	.word DOCOL
	.word w_HERE
	.word w_dash
	.word w_comma
	.word w_EXIT
n_BEGIN:
	.byte $C5,"BEGI",'N'|$80
	.word n_BACK
w_BEGIN:
	.word DOCOL
	.word w_q_COMP
	.word w_HERE
	.word w_1
	.word w_EXIT
n_ENDIF:
	.byte $C5,"ENDI",'F'|$80
	.word n_BEGIN
w_ENDIF:
	.word DOCOL
	.word w_q_COMP
	.word w_2
	.word w_q_PAIRS
	.word w_HERE
	.word w_OVER
	.word w_dash
	.word w_SWAP
	.word w_store
	.word w_EXIT
n_THEN:
	.byte $C4,"THE",'N'|$80
	.word n_ENDIF
w_THEN:
	.word DOCOL
	.word w_ENDIF
	.word w_EXIT
n_DO:
	.byte $C2,"D",'O'|$80
	.word n_THEN
w_DO:
	.word DOCOL
	.word w_COMPILE
	.word w_paren_DO_end
	.word w_HERE
	.word w_3
	.word w_EXIT
n_LOOP:
	.byte $C4,"LOO",'P'|$80
	.word n_DO
w_LOOP:
	.word DOCOL
	.word w_3
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_paren_LOOP_end
	.word w_BACK
	.word w_EXIT
n_plus_LOOP:
	.byte $C5,"+LOO",'P'|$80
	.word n_LOOP
w_plus_LOOP:
	.word DOCOL
	.word w_3
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_paren_plus_LOOP_end
	.word w_BACK
	.word w_EXIT
n_UNTIL:
	.byte $C5,"UNTI",'L'|$80
	.word n_plus_LOOP
w_UNTIL:
	.word DOCOL
	.word w_1
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_0BRANCH
	.word w_BACK
	.word w_EXIT
n_END:
	.byte $C3,"EN",'D'|$80
	.word n_UNTIL
w_END:
	.word DOCOL
	.word w_UNTIL
	.word w_EXIT
n_AGAIN:
	.byte $C5,"AGAI",'N'|$80
	.word n_END
w_AGAIN:
	.word DOCOL
	.word w_1
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_BRANCH
	.word w_BACK
	.word w_EXIT
n_REPEAT:
	.byte $C6,"REPEA",'T'|$80
	.word n_AGAIN
w_REPEAT:
	.word DOCOL
	.word w_gt_R
	.word w_gt_R
	.word w_AGAIN
	.word w_R_gt
	.word w_R_gt
	.word w_2
	.word w_dash
	.word w_ENDIF
	.word w_EXIT
n_IF:
	.byte $C2,"I",'F'|$80
	.word n_REPEAT
w_IF:
	.word DOCOL
	.word w_COMPILE
	.word w_0BRANCH
	.word w_HERE
	.word w_0
	.word w_comma
	.word w_2
	.word w_EXIT
n_ELSE:
	.byte $C4,"ELS",'E'|$80
	.word n_IF
w_ELSE:
	.word DOCOL
	.word w_2
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_BRANCH
	.word w_HERE
	.word w_0
	.word w_comma
	.word w_SWAP
	.word w_2
	.word w_ENDIF
	.word w_2
	.word w_EXIT
n_WHILE:
	.byte $C5,"WHIL",'E'|$80
	.word n_ELSE
w_WHILE:
	.word DOCOL
	.word w_IF
	.word w_2_plus
	.word w_EXIT
n_SPACES:
	.byte $86,"SPACE",'S'|$80
	.word n_WHILE
w_SPACES:
	.word DOCOL
	.word w_0
	.word w_MAX
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_47A8 - *)
	.word w_0
	.word w_paren_DO_end
t_47A2:
	.word w_SPACE
	.word w_paren_LOOP_end
	.word .loword(t_47A2 - *)
t_47A8:
	.word w_EXIT
n_lt_num:
	.byte $82,"<",'#'|$80
	.word n_SPACES
w_lt_num:
	.word DOCOL
	.word w_PAD
	.word w_HLD
	.word w_store
	.word w_EXIT
n_num_gt:
	.byte $82,"#",'>'|$80
	.word n_lt_num
w_num_gt:
	.word DOCOL
	.word w_DROP
	.word w_DROP
	.word w_HLD
	.word w_at
	.word w_PAD
	.word w_OVER
	.word w_dash
	.word w_EXIT
n_SIGN:
	.byte $84,"SIG",'N'|$80
	.word n_num_gt
w_SIGN:
	.word DOCOL
	.word w_ROT
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_47E6 - *)
	.word w_CLIT
	.byte $2D
	.word w_HOLD
t_47E6:
	.word w_EXIT
n_num:
	.byte $81,'#'|$80
	.word n_SIGN
w_num:
	.word DOCOL
	.word w_BASE
	.word w_at
	.word w_M_slash_MOD
	.word w_ROT
	.word w_CLIT
	.byte $09
	.word w_OVER
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_4806 - *)
	.word w_CLIT
	.byte $07
	.word w_plus
t_4806:
	.word w_CLIT
	.byte $30
	.word w_plus
	.word w_HOLD
	.word w_EXIT
n_num_S:
	.byte $82,"#",'S'|$80
	.word n_num
w_num_S:
	.word DOCOL
t_4816:
	.word w_num
	.word w_OVER
	.word w_OVER
	.word w_OR
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4816 - *)
	.word w_EXIT
n_D_dot_R:
	.byte $83,"D.",'R'|$80
	.word n_num_S
w_D_dot_R:
	.word DOCOL
	.word w_gt_R
	.word w_SWAP
	.word w_OVER
	.word w_DABS
	.word w_lt_num
	.word w_num_S
	.word w_SIGN
	.word w_num_gt
	.word w_R_gt
	.word w_OVER
	.word w_dash
	.word w_SPACES
	.word w_TYPE
	.word w_EXIT
n_dot_R:
	.byte $82,".",'R'|$80
	.word n_D_dot_R
w_dot_R:
	.word DOCOL
	.word w_gt_R
	.word w_S_gt_D
	.word w_R_gt
	.word w_D_dot_R
	.word w_EXIT
n_D_dot:
	.byte $82,"D",'.'|$80
	.word n_dot_R
w_D_dot:
	.word DOCOL
	.word w_0
	.word w_D_dot_R
	.word w_SPACE
	.word w_EXIT
n_dot:
	.byte $81,'.'|$80
	.word n_D_dot
w_dot:
	.word DOCOL
	.word w_S_gt_D
	.word w_D_dot
	.word w_EXIT
n_q:
	.byte $81,'?'|$80
	.word n_dot
w_q:
	.word DOCOL
	.word w_at
	.word w_dot
	.word w_EXIT
n_U_dot:
	.byte $82,"U",'.'|$80
	.word n_q
w_U_dot:
	.word DOCOL
	.word w_0
	.word w_D_dot
	.word w_EXIT
n_VLIST:
	.byte $85,"VLIS",'T'|$80
	.word n_U_dot
w_VLIST:
	.word DOCOL
	.word w_CLIT
	.byte $80
	.word w_OUT
	.word w_store
	.word w_CONTEXT
	.word w_at
	.word w_at
t_48A6:
	.word w_DUP
	.word w_C_at
	.word w_CLIT
	.byte $20
	.word w_AND
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_48DF - *)
	.word w_DUP
	.word w_C_at
	.word w_CLIT
	.byte $1F
	.word w_AND
	.word w_CLIT
	.byte $05
	.word w_plus
	.word w_OUT
	.word w_at
	.word w_plus
	.word w_C_slash_L
	.word w_gt
	.word w_0BRANCH
	.word .loword(t_48D9 - *)
	.word w_CR
	.word w_0
	.word w_OUT
	.word w_store
t_48D9:
	.word w_DUP
	.word w_ID_dot
	.word w_SPACE
t_48DF:
	.word w_gt_BODY
	.word w_LFA
	.word w_at
	.word w_DUP
	.word w_0_eq
	.word w_q_TERMINAL
	.word w_OR
	.word w_0BRANCH
	.word .loword(t_48A6 - *)
	.word w_DROP
	.word w_EXIT
n_MON:
	.byte $83,"MO",'N'|$80
	.word n_VLIST
w_MON:
	.word $FF69
n_LIST:
	.byte $84,"LIS",'T'|$80
	.word n_MON
w_LIST:
	.word DOCOL
	.word w_CR
	.word w_DUP
	.word w_SCR
	.word w_store
	.word w_paren_dot_quote_end
	.byte 6,$D3,$E3,$F2,$A0,$A3,$A0 ; Scr # 
	.word w_dot
	.word w_CLIT
	.byte $18
	.word w_0
	.word w_paren_DO_end
t_4920:
	.word w_CR
	.word w_I
	.word w_SCR
	.word w_at
	.word w_dot_LINE
	.word w_q_TERMINAL
	.word w_0BRANCH
	.word .loword(t_4932 - *)
	.word w_LEAVE
t_4932:
	.word w_paren_LOOP_end
	.word .loword(t_4920 - *)
	.word w_CR
	.word w_EXIT
n_MEMTOP:
	.byte $86,"MEMTO",'P'|$80
	.word n_LIST
w_MEMTOP:
	.word L0ECB
	.byte $28                      ; (
n_CALL:
	.byte $84,"CAL",'L'|$80
	.word n_MEMTOP
w_CALL:
	.word L494F
L494F:
	lda $00,x
	sta L4979
	lda $01,x
	sta L497A
	inx
	inx
	stx $12
	php
	ldy L1181
	lda ($10),y
	pha
	ldy L1163
	lda ($10),y
	pha
	ldy L116D
	lda ($10),y
	tax
	ldy L1177
	lda ($10),y
	tay
	pla
	plp
L4979 = * + 1
L497A = * + 2
	jsr $FC58
	php
	pha
	tya
	ldy L1177
	sta ($10),y
	ldy L116D
	txa
	sta ($10),y
	ldy L1163
	pla
	sta ($10),y
	ldy L1181
	pla
	sta ($10),y
	plp
	ldx $12
	jmp L089B

n_SERIAL_NUMBER:
	.byte $8D,"SERIAL-NUMBE",'R'|$80
	.word n_CALL
w_SERIAL_NUMBER:
	.word DOVAR
	.byte $4C,$00                  ; L.
n_SN:
	.byte $82,"S",'N'|$80
	.word n_SERIAL_NUMBER
w_SN:
	.word DOCOL
	.word w_1
	.word w_SWAP
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_49CC - *)
	.word w_0
	.word w_paren_DO_end
t_49C4:
	.word w_DUP
	.word w_plus
	.word w_paren_LOOP_end
	.word .loword(t_49C4 - *)
t_49CC:
	.word w_SERIAL_NUMBER
	.word w_at
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_49DA - *)
	.word w_0
	.word w_C_comma
t_49DA:
	.word w_EXIT
n_FIELD:
	.byte $85,"FIEL",'D'|$80
	.word n_SN
w_FIELD:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_C_comma
	.word w_DOES_gt
	.word w_C_at
	.word w_plus
	.word w_EXIT
n_INDEX:
	.byte $85,"INDE",'X'|$80
	.word n_FIELD
w_INDEX:
	.word DOCOL
	.word w_CR
	.word w_1_plus
	.word w_SWAP
	.word w_paren_DO_end
t_4A04:
	.word w_I
	.word w_3
	.word w_dot_R
	.word w_SPACE
	.word w_0
	.word w_I
	.word w_dot_LINE
	.word w_CR
	.word w_q_TERMINAL
	.word w_0BRANCH
	.word .loword(t_4A1C - *)
	.word w_LEAVE
t_4A1C:
	.word w_paren_LOOP_end
	.word .loword(t_4A04 - *)
	.word w_EXIT
n_FORGET:
	.byte $86,"FORGE",'T'|$80
	.word n_INDEX
w_FORGET:
	.word DOCOL
	.word w_tick
	.word w_NFA
	.word w_DUP
	.word w_FENCE
	.word w_at
	.word w_U_lt
	.word w_CLIT
	.byte $15
	.word w_q_ERROR
	.word w_gt_R
	.word w_VOC_LINK
	.word w_at
t_4A44:
	.word w_R_at
	.word w_OVER
	.word w_U_lt
	.word w_0BRANCH
	.word .loword(t_4A5C - *)
	.word w_DEFINITIONS
	.word w_at
	.word w_DUP
	.word w_VOC_LINK
	.word w_store
	.word w_BRANCH
	.word .loword(t_4A44 - *)
t_4A5C:
	.word w_DUP
	.word w_4
	.word w_dash
t_4A62:
	.word w_gt_BODY
	.word w_LFA
	.word w_at
	.word w_DUP
	.word w_R_at
	.word w_U_lt
	.word w_0BRANCH
	.word .loword(t_4A62 - *)
	.word w_OVER
	.word w_2
	.word w_dash
	.word w_store
	.word w_at
	.word w_q_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4A5C - *)
	.word w_R_gt
	.word w_DP
	.word w_store
	.word w_EXIT
n_CREATE__2:
	.byte $86,"CREAT",'E'|$80
	.word n_q_DOSERROR
w_CREATE__2:
	.word DOCOL
	.word w_CLIT
	.byte $07
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $07
	.word w_PARAMC_store
	.word w_CLIT
	.byte $05
	.word w_PARAM_store
	.word w_4
	.word w_PARAMC_store
	.word w_3
	.word w_PARAMC_store
	.word w_1
	.word w_PARAM_store
	.word w_GET_TIME
	.word w_CLIT
	.byte $0A
	.word w_PARAM_store
	.word w_CLIT
	.byte $08
	.word w_PARAM_store
	.word w_CLIT
	.byte $C0
	.word w_MLI
	.word w_EXIT
n_DESTROY:
	.byte $87,"DESTRO",'Y'|$80
	.word n_CREATE__2
w_DESTROY:
	.word DOCOL
	.word w_1
	.word w_0
	.word w_PARAMC_store
	.word w_1
	.word w_PARAM_store
	.word w_CLIT
	.byte $C1
	.word w_MLI
	.word w_EXIT
n_RENAME:
	.byte $86,"RENAM",'E'|$80
	.word n_DESTROY
w_RENAME:
	.word DOCOL
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_3
	.word w_PARAM_store
	.word w_1
	.word w_PARAM_store
	.word w_CLIT
	.byte $C2
	.word w_MLI
	.word w_EXIT
n_SET_FILE_INFO:
	.byte $8D,"SET-FILE-INF",'O'|$80
	.word n_RENAME
w_SET_FILE_INFO:
	.word DOCOL
	.word w_CLIT
	.byte $07
	.word w_0
	.word w_PARAMC_store
	.word w_CLIT
	.byte $05
	.word w_PARAM_store
	.word w_4
	.word w_PARAMC_store
	.word w_3
	.word w_PARAMC_store
	.word w_1
	.word w_PARAM_store
	.word w_GET_TIME
	.word w_CLIT
	.byte $0C
	.word w_PARAM_store
	.word w_CLIT
	.byte $0A
	.word w_PARAM_store
	.word w_CLIT
	.byte $C3
	.word w_MLI
	.word w_EXIT
n_GET_FILE_INFO:
	.byte $8D,"GET-FILE-INF",'O'|$80
	.word n_SET_FILE_INFO
w_GET_FILE_INFO:
	.word DOCOL
	.word w_CLIT
	.byte $0A
	.word w_0
	.word w_PARAMC_store
	.word w_1
	.word w_PARAM_store
	.word w_CLIT
	.byte $C4
	.word w_MLI
	.word w_q_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4B98 - *)
	.word w_3
	.word w_PARAMC_at
	.word w_4
	.word w_PARAMC_at
	.word w_CLIT
	.byte $05
	.word w_PARAM_at
	.word w_CLIT
	.byte $07
	.word w_PARAMC_at
	.word w_CLIT
	.byte $08
	.word w_PARAM_at
	.word w_CLIT
	.byte $0A
	.word w_PARAM_at
	.word w_CLIT
	.byte $0C
	.word w_PARAM_at
	.word w_CLIT
	.byte $0E
	.word w_PARAM_at
	.word w_CLIT
	.byte $10
	.word w_PARAM_at
	.word w_0
t_4B98:
	.word w_EXIT
n_ON_LINE:
	.byte $87,"ON-LIN",'E'|$80
	.word n_GET_FILE_INFO
w_ON_LINE:
	.word DOCOL
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $C5
	.word w_MLI
	.word w_EXIT
n_NEWLINE:
	.byte $87,"NEWLIN",'E'|$80
	.word n_ON_LINE
w_NEWLINE:
	.word DOCOL
	.word w_3
	.word w_0
	.word w_PARAMC_store
	.word w_3
	.word w_PARAMC_store
	.word w_2
	.word w_PARAMC_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $C9
	.word w_MLI
	.word w_EXIT
n_GET_MARK:
	.byte $88,"GET-MAR",'K'|$80
	.word n_NEWLINE
w_GET_MARK:
	.word DOCOL
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $CF
	.word w_MLI
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4C0E - *)
	.word w_2
	.word w_PARAM_at
	.word w_4
	.word w_PARAMC_at
	.word w_ROT
t_4C0E:
	.word w_EXIT
n_SET_EOF:
	.byte $87,"SET-EO",'F'|$80
	.word n_GET_MARK
w_SET_EOF:
	.word DOCOL
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_4
	.word w_PARAMC_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $D0
	.word w_MLI
	.word w_EXIT
n_SET_BUF:
	.byte $87,"SET-BU",'F'|$80
	.word n_SET_EOF
w_SET_BUF:
	.word DOCOL
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $D2
	.word w_MLI
	.word w_EXIT
n_GET_BUF:
	.byte $87,"GET-BU",'F'|$80
	.word n_SET_BUF
w_GET_BUF:
	.word DOCOL
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $D3
	.word w_MLI
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4C7F - *)
	.word w_2
	.word w_PARAM_at
	.word w_SWAP
t_4C7F:
	.word w_EXIT
n_ALLOC_INTERRUPT:
	.byte $8F,"ALLOC-INTERRUP",'T'|$80
	.word n_GET_BUF
w_ALLOC_INTERRUPT:
	.word DOCOL
	.word w_2
	.word w_0
	.word w_PARAMC_store
	.word w_2
	.word w_PARAM_store
	.word w_CLIT
	.byte $40
	.word w_MLI
	.word w_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4CB2 - *)
	.word w_1
	.word w_PARAMC_at
	.word w_SWAP
t_4CB2:
	.word w_EXIT
n_DEALLOC_INTERRUPT:
	.byte $91,"DEALLOC-INTERRUP",'T'|$80
	.word n_ALLOC_INTERRUPT
w_DEALLOC_INTERRUPT:
	.word DOCOL
	.word w_1
	.word w_0
	.word w_PARAMC_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $41
	.word w_MLI
	.word w_EXIT
n_READ_BLOCK:
	.byte $8A,"READ-BLOC",'K'|$80
	.word n_DEALLOC_INTERRUPT
w_READ_BLOCK:
	.word DOCOL
	.word w_3
	.word w_0
	.word w_PARAMC_store
	.word w_4
	.word w_PARAM_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $80
	.word w_MLI
	.word w_EXIT
n_WRITE_BLOCK:
	.byte $8B,"WRITE-BLOC",'K'|$80
	.word n_READ_BLOCK
w_WRITE_BLOCK:
	.word DOCOL
	.word w_3
	.word w_0
	.word w_PARAMC_store
	.word w_4
	.word w_PARAM_store
	.word w_2
	.word w_PARAM_store
	.word w_1
	.word w_PARAMC_store
	.word w_CLIT
	.byte $81
	.word w_MLI
	.word w_EXIT
n_QUIT_SYSTEM:
	.byte $8B,"QUIT-SYSTE",'M'|$80
	.word n_WRITE_BLOCK
w_QUIT_SYSTEM:
	.word DOCOL
	.word w_0
	.word w_LEVEL
	.word w_C_store
	.word w_0
	.word w_CLOSE
	.word w_DROP
	.word w_4
	.word w_0
	.word w_PARAMC_store
	.word w_0
	.word w_1
	.word w_PARAMC_store
	.word w_0
	.word w_2
	.word w_PARAM_store
	.word w_0
	.word w_4
	.word w_PARAMC_store
	.word w_0
	.word w_CLIT
	.byte $05
	.word w_PARAM_store
	.word w_CLIT
	.byte $65
	.word w_MLI
	.word w_EXIT
n_BYE:
	.byte $83,"BY",'E'|$80
	.word n_FORGET
w_BYE:
	.word DOCOL
	.word w_CLIT
	.byte $1A
	.word w_EMIT
	.word w_paren_dot_quote_end
	.byte 1,"1"
	.word w_CLIT
	.byte $1A
	.word w_EMIT
	.word w_LIT
	.word $FC58
	.word w_CALL
	.word w_QUIT_SYSTEM
	.word w_EXIT
n_FILENAME:
	.byte $88,"FILENAM",'E'|$80
	.word n_BYE
w_FILENAME:
	.word DOCOL
	.word w_CREATE
	.word w_HERE
	.word w_CLIT
	.byte $40
	.word w_BLANK
	.word w_BL
	.word w_WORD
	.word w_DROP
	.word w_CLIT
	.byte $40
	.word w_ALLOT
	.word w_EXIT
n_ASSEMBLER:
	.byte $89,"ASSEMBLE",'R'|$80
	.word n_FILENAME
w_ASSEMBLER:
	.word L1490
	.byte $19,$1B,$81,$A0,$F2,$53,$52,$41 ; ... rSRA
n_PUSH:
	.byte $84,"PUS",'H'|$80
	.word $1B2D
w_PUSH:
	.word DOCON
	.word L0894
n_PUSH0A:
	.byte $86,"PUSH0",'A'|$80
	.word n_PUSH
w_PUSH0A:
	.word DOCON
	.word L0C1C
n_PUT:
	.byte $83,"PU",'T'|$80
	.word n_PUSH0A
w_PUT:
	.word DOCON
	.word L0896
n_NEXT:
	.byte $84,"NEX",'T'|$80
	.word n_PUT
w_NEXT:
	.word DOCON
	.word L089B
n_SETUP:
	.byte $85,"SETU",'P'|$80
	.word n_NEXT
w_SETUP:
	.word DOCON
	.word L08C6
n_POPTWO:
	.byte $86,"POPTW",'O'|$80
	.word n_SETUP
w_POPTWO:
	.word DOCON
	.word L09B0
n_POP:
	.byte $83,"PO",'P'|$80
	.word n_POPTWO
w_POP:
	.word DOCON
	.word L09B2
n_N:
	.byte $81,'N'|$80
	.word n_POP
w_N:
	.word DOCON
	.word $0003
n_IP:
	.byte $82,"I",'P'|$80
	.word n_N
w_IP:
	.word DOCON
	.word IP
n_W:
	.byte $81,'W'|$80
	.word n_IP
w_W:
	.word DOCON
	.word W
n_UP:
	.byte $82,"U",'P'|$80
	.word n_W
w_UP:
	.word DOCON
	.word $0010
n_XSAVE:
	.byte $85,"XSAV",'E'|$80
	.word n_UP
w_XSAVE:
	.word DOCON
	.word $0012
n_PUSH0:
	.byte $85,"PUSH",'0'|$80
	.word n_XSAVE
w_PUSH0:
	.word DOCON
	.word L0EE8
n_PUSHTRUE:
	.byte $88,"PUSHTRU",'E'|$80
	.word n_PUSH0
w_PUSHTRUE:
	.word DOCON
	.word L0EE4
n_INDEX__2:
	.byte $85,"INDE",'X'|$80
	.word n_PUSHTRUE
w_INDEX__2:
	.word DOVAR
	.byte $09,$09,$05,$15,$15,$01,$11,$80 ; ........
	.byte $09,$80,$0D,$1D,$19,$80,$80,$80 ; ........
	.byte $80,$00,$04,$14,$14,$80,$80,$80 ; ........
	.byte $80,$80,$0C,$1C,$1C,$80,$80,$2C ; .......,
n_MODE:
	.byte $84,"MOD",'E'|$80
	.word n_INDEX__2
w_MODE:
	.word DOVAR
	.byte $02,$00                  ; ..
n_dot_A:
	.byte $82,".",'A'|$80
	.word n_MODE
w_dot_A:
	.word DOCOL
	.word w_0
	.word w_MODE
	.word w_store
	.word w_EXIT
n_num__2:
	.byte $81,'#'|$80
	.word n_dot_A
w_num__2:
	.word DOCOL
	.word w_1
	.word w_MODE
	.word w_store
	.word w_EXIT
n_MEM:
	.byte $83,"ME",'M'|$80
	.word n_num__2
w_MEM:
	.word DOCOL
	.word w_2
	.word w_MODE
	.word w_store
	.word w_EXIT
n_comma_X:
	.byte $82,",",'X'|$80
	.word n_MEM
w_comma_X:
	.word DOCOL
	.word w_3
	.word w_MODE
	.word w_store
	.word w_EXIT
n_comma_Y:
	.byte $82,",",'Y'|$80
	.word n_comma_X
w_comma_Y:
	.word DOCOL
	.word w_4
	.word w_MODE
	.word w_store
	.word w_EXIT
n_X_end:
	.byte $82,"X",')'|$80
	.word n_comma_Y
w_X_end:
	.word DOCOL
	.word w_CLIT
	.byte $05
	.word w_MODE
	.word w_store
	.word w_EXIT
n_end_Y:
	.byte $82,")",'Y'|$80
	.word n_X_end
w_end_Y:
	.word DOCOL
	.word w_CLIT
	.byte $06
	.word w_MODE
	.word w_store
	.word w_EXIT
n_end__2:
	.byte $81,')'|$80
	.word n_end_Y
w_end__2:
	.word DOCOL
	.word w_CLIT
	.byte $0F
	.word w_MODE
	.word w_store
	.word w_EXIT
n_BOT:
	.byte $83,"BO",'T'|$80
	.word n_end__2
w_BOT:
	.word DOCOL
	.word w_0
	.word w_comma_X
	.word w_EXIT
n_SEC:
	.byte $83,"SE",'C'|$80
	.word n_BOT
w_SEC:
	.word DOCOL
	.word w_2
	.word w_comma_X
	.word w_EXIT
n_TOP:
	.byte $83,"TO",'P'|$80
	.word n_SEC
w_TOP:
	.word DOCOL
	.word w_BOT
	.word w_EXIT
n_lt_BOT:
	.byte $84,"<BO",'T'|$80
	.word n_TOP
w_lt_BOT:
	.word DOCOL
	.word w_LIT
	.word $0100
	.word w_comma_X
	.word w_EXIT
n_RP_end:
	.byte $83,"RP",')'|$80
	.word n_lt_BOT
w_RP_end:
	.word DOCOL
	.word w_LIT
	.word $0101
	.word w_comma_X
	.word w_EXIT
n_UPMODE:
	.byte $86,"UPMOD",'E'|$80
	.word n_RP_end
w_UPMODE:
	.word DOCOL
	.word w_0BRANCH
	.word .loword(t_4F7D - *)
	.word w_MODE
	.word w_C_at
	.word w_CLIT
	.byte $08
	.word w_AND
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_4F7D - *)
	.word w_CLIT
	.byte $08
	.word w_MODE
	.word w_plus_store
t_4F7D:
	.word w_1
	.word w_MODE
	.word w_C_at
	.word w_CLIT
	.byte $0F
	.word w_AND
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_4F9A - *)
	.word w_0
	.word w_paren_DO_end
t_4F92:
	.word w_DUP
	.word w_plus
	.word w_paren_LOOP_end
	.word .loword(t_4F92 - *)
t_4F9A:
	.word w_OVER
	.word w_1_plus
	.word w_at
	.word w_AND
	.word w_0_eq
	.word w_EXIT
n_CPU:
	.byte $83,"CP",'U'|$80
	.word n_UPMODE
w_CPU:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_C_comma
	.word w_DOES_gt
	.word w_C_at
	.word w_C_comma
	.word w_MEM
	.word w_EXIT
n_BRK_comma:
	.byte $84,"BRK",','|$80
	.word n_CPU
w_BRK_comma:
	.word L1490
	.byte $B4,$4F,$00              ; 4O.
n_CLC_comma:
	.byte $84,"CLC",','|$80
	.word n_BRK_comma
w_CLC_comma:
	.word L1490
	.byte $B4,$4F,$18              ; 4O.
n_CLD_comma:
	.byte $84,"CLD",','|$80
	.word n_CLC_comma
w_CLD_comma:
	.word L1490
	.byte $B4,$4F,$D8              ; 4OX
n_CLI_comma:
	.byte $84,"CLI",','|$80
	.word n_CLD_comma
w_CLI_comma:
	.word L1490
	.byte $B4,$4F,$58              ; 4OX
n_CLV_comma:
	.byte $84,"CLV",','|$80
	.word n_CLI_comma
w_CLV_comma:
	.word L1490
	.byte $B4,$4F,$B8              ; 4O8
n_DEX_comma:
	.byte $84,"DEX",",",' '|$80
	.word n_CLV_comma
w_DEX_comma:
	.word L1490
	.byte $B4,$4F,$CA              ; 4OJ
n_DEY_comma:
	.byte $84,"DEY",','|$80
	.word n_DEX_comma
w_DEY_comma:
	.word L1490
	.byte $B4,$4F,$88              ; 4O.
n_INX_comma:
	.byte $84,"INX",','|$80
	.word n_DEY_comma
w_INX_comma:
	.word L1490
	.byte $B4,$4F,$E8              ; 4Oh
n_INY_comma:
	.byte $84,"INY",','|$80
	.word n_INX_comma
w_INY_comma:
	.word L1490
	.byte $B4,$4F,$C8              ; 4OH
n_NOP_comma:
	.byte $84,"NOP",','|$80
	.word n_INY_comma
w_NOP_comma:
	.word L1490
	.byte $B4,$4F,$EA              ; 4Oj
n_PHA_comma:
	.byte $84,"PHA",','|$80
	.word n_NOP_comma
w_PHA_comma:
	.word L1490
	.byte $B4,$4F,$48              ; 4OH
n_PHP_comma:
	.byte $84,"PHP",','|$80
	.word n_PHA_comma
w_PHP_comma:
	.word L1490
	.byte $B4,$4F,$08              ; 4O.
n_PLA_comma:
	.byte $84,"PLA",','|$80
	.word n_PHP_comma
w_PLA_comma:
	.word L1490
	.byte $B4,$4F,$68              ; 4Oh
n_PLP_comma:
	.byte $84,"PLP",','|$80
	.word n_PLA_comma
w_PLP_comma:
	.word L1490
	.byte $B4,$4F,$28              ; 4O(
n_RTI_comma:
	.byte $84,"RTI",','|$80
	.word n_PLP_comma
w_RTI_comma:
	.word L1490
	.byte $B4,$4F,$40              ; 4O@
n_RTS_comma:
	.byte $84,"RTS",','|$80
	.word n_RTI_comma
w_RTS_comma:
	.word L1490
	.byte $B4,$4F,$60              ; 4O`
n_SEC_comma:
	.byte $84,"SEC",','|$80
	.word n_RTS_comma
w_SEC_comma:
	.word L1490
	.byte $B4,$4F,$38              ; 4O8
n_SED_comma:
	.byte $84,"SED",','|$80
	.word n_SEC_comma
w_SED_comma:
	.word L1490
	.byte $B4,$4F,$F8              ; 4Ox
n_SEI_comma:
	.byte $84,"SEI",','|$80
	.word n_SED_comma
w_SEI_comma:
	.word L1490
	.byte $B4,$4F,$78              ; 4Ox
n_TAX_comma:
	.byte $84,"TAX",','|$80
	.word n_SEI_comma
w_TAX_comma:
	.word L1490
	.byte $B4,$4F,$AA              ; 4O*
n_TAY_comma:
	.byte $84,"TAY",','|$80
	.word n_TAX_comma
w_TAY_comma:
	.word L1490
	.byte $B4,$4F,$A8              ; 4O(
n_TSX_comma:
	.byte $84,"TSX",','|$80
	.word n_TAY_comma
w_TSX_comma:
	.word L1490
	.byte $B4,$4F,$BA              ; 4O:
n_TXA_comma:
	.byte $84,"TXA",','|$80
	.word n_TSX_comma
w_TXA_comma:
	.word L1490
	.byte $B4,$4F,$8A              ; 4O.
n_TXS_comma:
	.byte $84,"TXS",','|$80
	.word n_TXA_comma
w_TXS_comma:
	.word L1490
	.byte $B4,$4F,$9A              ; 4O.
n_TYA_comma:
	.byte $84,"TYA",','|$80
	.word n_TXS_comma
w_TYA_comma:
	.word L1490
	.byte $B4,$4F,$98              ; 4O.
n_M_slash_CPU:
	.byte $85,"M/CP",'U'|$80
	.word n_TYA_comma
w_M_slash_CPU:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_C_comma
	.word w_comma
	.word w_DOES_gt
	.word w_DUP
	.word w_1_plus
	.word w_C_at
	.word w_CLIT
	.byte $80
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_5111 - *)
	.word w_CLIT
	.byte $10
	.word w_MODE
	.word w_plus_store
t_5111:
	.word w_OVER
	.word w_LIT
	.word $FF00
	.word w_AND
	.word w_UPMODE
	.word w_UPMODE
	.word w_0BRANCH
	.word .loword(t_512D - *)
	.word w_MEM
	.word w_CR
	.word w_LATEST
	.word w_ID_dot
	.word w_3
	.word w_ERROR
t_512D:
	.word w_C_at
	.word w_MODE
	.word w_C_at
	.word w_INDEX__2
	.word w_plus
	.word w_C_at
	.word w_plus
	.word w_C_comma
	.word w_MODE
	.word w_C_at
	.word w_CLIT
	.byte $07
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_5164 - *)
	.word w_MODE
	.word w_C_at
	.word w_CLIT
	.byte $0F
	.word w_AND
	.word w_CLIT
	.byte $07
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_5162 - *)
	.word w_C_comma
	.word w_BRANCH
	.word .loword(t_5164 - *)
t_5162:
	.word w_comma
t_5164:
	.word w_MEM
	.word w_EXIT
n_ADC_comma:
	.byte $84,"ADC",','|$80
	.word n_M_slash_CPU
w_ADC_comma:
	.word L1490
	.byte $FB,$50,$60,$6E,$1C      ; {P`n.
n_AND_comma:
	.byte $84,"AND",','|$80
	.word n_ADC_comma
w_AND_comma:
	.word L1490
	.byte $FB,$50,$20,$6E,$1C      ; {P n.
n_CMP_comma:
	.byte $84,"CMP",','|$80
	.word n_AND_comma
w_CMP_comma:
	.word L1490
	.byte $FB,$50,$C0,$6E,$1C      ; {P@n.
n_EOR_comma:
	.byte $84,"EOR",','|$80
	.word n_CMP_comma
w_EOR_comma:
	.word L1490
	.byte $FB,$50,$40,$6E,$1C      ; {P@n.
n_LDA_comma:
	.byte $84,"LDA",','|$80
	.word n_EOR_comma
w_LDA_comma:
	.word L1490
	.byte $FB,$50,$A0,$6E,$1C      ; {P n.
n_ORA_comma:
	.byte $84,"ORA",','|$80
	.word n_LDA_comma
w_ORA_comma:
	.word L1490
	.byte $FB,$50,$00,$6E,$1C      ; {P.n.
n_SBC_comma:
	.byte $84,"SBC",','|$80
	.word n_ORA_comma
w_SBC_comma:
	.word L1490
	.byte $FB,$50,$E0,$6E,$1C      ; {P`n.
n_STA_comma:
	.byte $84,"STA",','|$80
	.word n_SBC_comma
w_STA_comma:
	.word L1490
	.byte $FB,$50,$80,$6C,$1C      ; {P.l.
n_ASL_comma:
	.byte $84,"ASL",','|$80
	.word n_STA_comma
w_ASL_comma:
	.word L1490
	.byte $FB,$50,$01,$0D,$0D      ; {P...
n_DEC_comma:
	.byte $84,"DEC",','|$80
	.word n_ASL_comma
w_DEC_comma:
	.word L1490
	.byte $FB,$50,$C1,$0C,$0C      ; {PA..
n_INC_comma:
	.byte $84,"INC",','|$80
	.word n_DEC_comma
w_INC_comma:
	.word L1490
	.byte $FB,$50,$E1,$0C,$0C      ; {Pa..
n_LSR_comma:
	.byte $84,"LSR",','|$80
	.word n_INC_comma
w_LSR_comma:
	.word L1490
	.byte $FB,$50,$41,$0D,$0D      ; {PA..
n_ROL_comma:
	.byte $84,"ROL",','|$80
	.word n_LSR_comma
w_ROL_comma:
	.word L1490
	.byte $FB,$50,$21,$0D,$0D      ; {P!..
n_ROR_comma:
	.byte $84,"ROR",','|$80
	.word n_ROL_comma
w_ROR_comma:
	.word L1490
	.byte $FB,$50,$61,$0D,$0D      ; {Pa..
n_STX_comma:
	.byte $84,"STX",','|$80
	.word n_ROR_comma
w_STX_comma:
	.word L1490
	.byte $FB,$50,$81,$14,$04      ; {P...
n_CPX_comma:
	.byte $84,"CPX",','|$80
	.word n_STX_comma
w_CPX_comma:
	.word L1490
	.byte $FB,$50,$E0,$86,$04      ; {P`..
n_CPY_comma:
	.byte $84,"CPY",','|$80
	.word n_CPX_comma
w_CPY_comma:
	.word L1490
	.byte $FB,$50,$C0,$86,$04      ; {P@..
n_LDX_comma:
	.byte $84,"LDX",','|$80
	.word n_CPY_comma
w_LDX_comma:
	.word L1490
	.byte $FB,$50,$A2,$96,$14      ; {P"..
n_LDY_comma:
	.byte $84,"LDY",','|$80
	.word n_LDX_comma
w_LDY_comma:
	.word L1490
	.byte $FB,$50,$A0,$8E,$0C      ; {P ..
n_STY_comma:
	.byte $84,"STY",','|$80
	.word n_LDY_comma
w_STY_comma:
	.word L1490
	.byte $FB,$50,$80,$8C,$04      ; {P...
n_JSR_comma:
	.byte $84,"JSR",','|$80
	.word n_STY_comma
w_JSR_comma:
	.word L1490
	.byte $FB,$50,$14,$80,$04      ; {P...
n_JMP_comma:
	.byte $84,"JMP",','|$80
	.word n_JSR_comma
w_JMP_comma:
	.word L1490
	.byte $FB,$50,$40,$80,$84      ; {P@..
n_BIT_comma:
	.byte $84,"BIT",','|$80
	.word n_JMP_comma
w_BIT_comma:
	.word L1490
	.byte $FB,$50,$20,$84,$04      ; {P ..
n_BEGIN_comma:
	.byte $86,"BEGIN",','|$80
	.word n_BIT_comma
w_BEGIN_comma:
	.word DOCOL
	.word w_HERE
	.word w_1
	.word w_EXIT
n_UNTIL_comma:
	.byte $86,"UNTIL",','|$80
	.word n_BEGIN_comma
w_UNTIL_comma:
	.word DOCOL
	.word w_gt_R
	.word w_1
	.word w_q_PAIRS
	.word w_R_gt
	.word w_C_comma
	.word w_HERE
	.word w_1_plus
	.word w_dash
	.word w_C_comma
	.word w_EXIT
n_END_comma:
	.byte $84,"END",','|$80
	.word n_UNTIL_comma
w_END_comma:
	.word DOCOL
	.word w_UNTIL_comma
	.word w_EXIT
n_IF_comma:
	.byte $83,"IF",','|$80
	.word n_END_comma
w_IF_comma:
	.word DOCOL
	.word w_C_comma
	.word w_HERE
	.word w_0
	.word w_C_comma
	.word w_2
	.word w_EXIT
n_ENDIF_comma:
	.byte $86,"ENDIF",','|$80
	.word n_IF_comma
w_ENDIF_comma:
	.word DOCOL
	.word w_2
	.word w_q_PAIRS
	.word w_HERE
	.word w_OVER
	.word w_C_at
	.word w_0BRANCH
	.word .loword(t_531C - *)
	.word w_SWAP
	.word w_store
	.word w_BRANCH
	.word .loword(t_5326 - *)
t_531C:
	.word w_OVER
	.word w_1_plus
	.word w_dash
	.word w_SWAP
	.word w_C_store
t_5326:
	.word w_EXIT
n_THEN_comma:
	.byte $85,"THEN",','|$80
	.word n_ENDIF_comma
w_THEN_comma:
	.word DOCOL
	.word w_ENDIF_comma
	.word w_EXIT
n_ELSE_comma:
	.byte $85,"ELSE",','|$80
	.word n_THEN_comma
w_ELSE_comma:
	.word DOCOL
	.word w_2
	.word w_q_PAIRS
	.word w_HERE
	.word w_1_plus
	.word w_1
	.word w_JMP_comma
	.word w_SWAP
	.word w_HERE
	.word w_OVER
	.word w_1_plus
	.word w_dash
	.word w_SWAP
	.word w_C_store
	.word w_2
	.word w_EXIT
n_NOT:
	.byte $83,"NO",'T'|$80
	.word n_ELSE_comma
w_NOT:
	.word DOCOL
	.word w_CLIT
	.byte $20
	.word w_plus
	.word w_EXIT
n_WHILE_comma:
	.byte $86,"WHILE",','|$80
	.word n_NOT
w_WHILE_comma:
	.word DOCOL
	.word w_gt_R
	.word w_DUP
	.word w_1
	.word w_q_PAIRS
	.word w_R_gt
	.word w_IF_comma
	.word w_2_plus
	.word w_EXIT
n_REPEAT_comma:
	.byte $87,"REPEAT",','|$80
	.word n_WHILE_comma
w_REPEAT_comma:
	.word DOCOL
	.word w_gt_R
	.word w_gt_R
	.word w_1
	.word w_q_PAIRS
	.word w_JMP_comma
	.word w_R_gt
	.word w_R_gt
	.word w_2
	.word w_dash
	.word w_ENDIF_comma
	.word w_EXIT
n_CS:
	.byte $82,"C",'S'|$80
	.word n_REPEAT_comma
w_CS:
	.word DOCON
	.word $0090
n_VS:
	.byte $82,"V",'S'|$80
	.word n_CS
w_VS:
	.word DOCON
	.word $0050
n_0_eq__2:
	.byte $82,"0",'='|$80
	.word n_VS
w_0_eq__2:
	.word DOCON
	.word $00D0
n_0_lt__2:
	.byte $82,"0",'<'|$80
	.word n_0_eq__2
w_0_lt__2:
	.word DOCON
	.word $0010
n_gt_eq:
	.byte $82,">",'='|$80
	.word n_0_lt__2
w_gt_eq:
	.word DOCON
	.word $0090
n_END_CODE:
	.byte $88,"END-COD",'E'|$80
	.word n_gt_eq
w_END_CODE:
	.word DOCOL
	.word w_CURRENT
	.word w_at
	.word w_CONTEXT
	.word w_store
	.word w_q_CSP
	.word w_SMUDGE
	.word w_EXIT
n_C_semi:
	.byte $82,"C",';'|$80
	.word n_END_CODE
w_C_semi:
	.word DOCOL
	.word w_END_CODE
	.word w_EXIT
n_CODE:
	.byte $C4,"COD",'E'|$80
	.word n_ASSEMBLER
w_CODE:
	.word DOCOL
	.word w_q_EXEC
	.word w_CREATE
	.word w_SMUDGE
	.word w_ASSEMBLER
	.word w_MEM
	.word w_SP_at
	.word w_CSP
	.word w_store
	.word w_LATEST
	.word w_gt_BODY
	.word w_DUP
	.word w_2
	.word w_dash
	.word w_store
	.word w_EXIT
n_PICK:
	.byte $84,"PIC",'K'|$80
	.word n_CODE
w_PICK:
	.word L542D
L542D:
	stx $12
	lda $00,x
	asl a
	adc $12
	tax
	lda $00,x
	pha
	lda $01,x
	ldx $12
	jmp L0896

n_SEED:
	.byte $84,"SEE",'D'|$80
	.word n_PICK
w_SEED:
	.word DOVAR
	.byte $80,$4B                  ; .K
n_RND:
	.byte $83,"RN",'D'|$80
	.word n_SEED
w_RND:
	.word DOCOL
	.word w_SEED
	.word w_at
	.word w_LIT
	.word $28E7
	.word w_UM_star
	.word w_LIT
	.word $39F0
	.word w_0
	.word w_D_plus
	.word w_DROP
	.word w_DUP
	.word w_SEED
	.word w_store
	.word w_UM_star
	.word w_SWAP
	.word w_DROP
	.word w_EXIT
n_2_star:
	.byte $82,"2",'*'|$80
	.word n_RND
w_2_star:
	.word L547B
L547B:
	asl $00,x
	rol $01,x
	jmp L089B

n_2_slash:
	.byte $82,"2",'/'|$80
	.word n_2_star
w_2_slash:
	.word L5489
L5489:
	lda $01,x
	asl a
	ror $01,x
	ror $00,x
	jmp L089B

L5493:
	sec
	lda $00,x
	sbc #$01
	sta $00,x
	lda $01,x
	sbc #$00
	sta $01,x
	rts

	.byte $00                      ; .
n_1__3:
	.byte $82,"1",'-'|$80
	.word n_2_slash
w_1__3:
	.word L54A9
L54A9:
	jsr L5493
	jmp L089B

n_2__2:
	.byte $82,"2",'-'|$80
	.word n_1__3
w_2__2:
	.word L54B6
L54B6:
	jsr L5493
	jsr L5493
	jmp L089B

n_CMOVE_gt:
	.byte $86,"CMOVE",'>'|$80
	.word n_2__2
w_CMOVE_gt:
	.word L54CA
L54CA:
	lda #$03
	jsr L08C6
	stx $12
	clc
	lda $04
	adc $06
	sta $06
	clc
	lda $04
	adc $08
	sta $08
	ldy $03
	beq L54EC
L54E3:
	dey
	lda ($07),y
	sta ($05),y
	cpy #$00
	bne L54E3
L54EC:
	ldx $04
	beq L5500
L54F0:
	dec $06
	dec $08
L54F4:
	dey
	lda ($07),y
	sta ($05),y
	cpy #$00
	bne L54F4
	dex
	bne L54F0
L5500:
	ldx $12
	jmp L089B

n_TEXT:
	.byte $85,"-TEX",'T'|$80
	.word n_CMOVE_gt
w_TEXT:
	.word L550F
L550F:
	lda #$03
	jsr L08C6
L5514:
	cpy $05
	bne L5521
	dec $06
	bpl L5521
	lda #$00
	jmp L0C1C

L5521:
	lda ($07),y
	cmp ($03),y
	beq L5539
	bcs L5531
	lda #$FF
	pha
	lda #$FF
	jmp L5536

L5531:
	lda #$01
	pha
	lda #$00
L5536:
	jmp L0894

L5539:
	iny
	bne L5514
	inc $08
	inc $04
	jmp L5514

	.byte $00                      ; .
n_J:
	.byte $81,'J'|$80
	.word n_TEXT
w_J:
	.word L554A
L554A:
	stx $12
	tsx
	lda $0105,x
	pha
	lda $0106,x
	ldx $12
	jmp L0894

n_I_tick:
	.byte $82,"I",$27|$80
	.word n_J
w_I_tick:
	.word L5560
L5560:
	stx $12
	tsx
	lda $0103,x
	pha
	lda $0104,x
	ldx $12
	jmp L0894

n_paren_ABORT_quote_end:
	.byte $88,"(ABORT",$22,')'|$80
	.word n_I_tick
w_paren_ABORT_quote_end:
	.word DOCOL
	.word w_0BRANCH
	.word .loword(t_558C - *)
	.word w_R_at
	.word w_COUNT
	.word w_TYPE
	.word w_QUIT
	.word w_BRANCH
	.word .loword(t_5598 - *)
t_558C:
	.word w_R_at
	.word w_C_at
	.word w_1_plus
	.word w_R_gt
	.word w_plus
	.word w_gt_R
t_5598:
	.word w_EXIT
n_ABORT_quote:
	.byte $C6,"ABORT",'"'|$80
	.word n_paren_ABORT_quote_end
w_ABORT_quote:
	.word DOCOL
	.word w_q_COMP
	.word w_COMPILE
	.word w_paren_ABORT_quote_end
	.word w_CLIT
	.byte $22
	.word w_WORD
	.word w_C_at
	.word w_1_plus
	.word w_ALLOT
	.word w_EXIT
n_dot_S:
	.byte $82,".",'S'|$80
	.word n_ABORT_quote
w_dot_S:
	.word DOCOL
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 7,"==TOS=="
	.word w_CR
	.word w_SP_at
	.word w_TOS
	.word w_at
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_55F4 - *)
	.word w_TOS
	.word w_at
	.word w_SP_at
	.word w_2_plus
	.word w_paren_DO_end
t_55E3:
	.word w_I
	.word w_at
	.word w_CLIT
	.byte $07
	.word w_dot_R
	.word w_CR
	.word w_2
	.word w_paren_plus_LOOP_end
	.word .loword(t_55E3 - *)
t_55F4:
	.word w_paren_dot_quote_end
	.byte 7,"==BOS=="
	.word w_CR
	.word w_EXIT
n_SGN:
	.byte $83,"SG",'N'|$80
	.word n_dot_S
w_SGN:
	.word DOCOL
	.word w_DUP
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_5618 - *)
	.word w_1__2
	.word w_BRANCH
	.word .loword(t_561C - *)
t_5618:
	.word w_0_eq
	.word w_1_plus
t_561C:
	.word w_EXIT
n_2SWAP:
	.byte $85,"2SWA",'P'|$80
	.word n_SGN
w_2SWAP:
	.word L5628
L5628:
	lda $00,x
	ldy $04,x
	sta $04,x
	sty $00,x
	lda $01,x
	ldy $05,x
	sta $05,x
	sty $01,x
	lda $02,x
	ldy $06,x
	sty $02,x
	sta $06,x
	lda $03,x
	ldy $07,x
	sty $03,x
	sta $07,x
	jmp L089B

n_2DUP:
	.byte $84,"2DU",'P'|$80
	.word n_2SWAP
w_2DUP:
	.word L5654
L5654:
	dex
	dex
	dex
	dex
	lda $04,x
	sta $00,x
	lda $05,x
	sta $01,x
	lda $06,x
	sta $02,x
	lda $07,x
	sta $03,x
	jmp L089B

n_2OVER:
	.byte $85,"2OVE",'R'|$80
	.word n_2DUP
w_2OVER:
	.word L5675
L5675:
	dex
	dex
	dex
	dex
	lda $08,x
	sta $00,x
	lda $09,x
	sta $01,x
	lda $0A,x
	sta $02,x
	lda IP,x
	sta $03,x
	jmp L089B

n_2DROP:
	.byte $85,"2DRO",'P'|$80
	.word n_2OVER
w_2DROP:
	.word L5696
L5696:
	jmp L09B0

n_D:
	.byte $82,"D",'-'|$80
	.word n_2DROP
w_D:
	.word DOCOL
	.word w_DNEGATE
	.word w_D_plus
	.word w_EXIT
n_D_eq:
	.byte $82,"D",'='|$80
	.word n_D
w_D_eq:
	.word L56AD
L56AD:
	lda $00,x
	cmp $04,x
	bne L56C6
	lda $01,x
	cmp $05,x
	bne L56C6
	lda $02,x
	cmp $06,x
	bne L56C6
	lda $03,x
	cmp $07,x
	bne L56C6
	dey
L56C6:
	txa
	sec
	sbc #$06
	tax
	sty $01,x
	sty $00,x
	jmp L089B

n_D0_eq:
	.byte $83,"D0",'='|$80
	.word n_D_eq
w_D0_eq:
	.word L56DA
L56DA:
	lda $00,x
	ora $01,x
	ora $02,x
	ora $03,x
	bne L56E5
	dey
L56E5:
	inx
	inx
	sty $01,x
	sty $00,x
	jmp L089B

n_D_lt:
	.byte $82,"D",'<'|$80
	.word n_D0_eq
w_D_lt:
	.word L56F5
L56F5:
	sec
	lda $04,x
	sbc $00,x
	lda $05,x
	sbc $01,x
	lda $06,x
	sbc $02,x
	lda $07,x
	sbc $03,x
	bvc L570A
	eor #$50
L570A:
	bpl L570D
	dey
L570D:
	txa
	sec
	sbc #$06
	tax
	sty $01,x
	sty $00,x
	jmp L089B

n_D_gt:
	.byte $82,"D",'>'|$80
	.word n_D_lt
w_D_gt:
	.word DOCOL
	.word w_2SWAP
	.word w_D_lt
	.word w_EXIT
n_U_dot_R:
	.byte $83,"U.",'R'|$80
	.word n_D_gt
w_U_dot_R:
	.word DOCOL
	.word w_0
	.word w_SWAP
	.word w_D_dot_R
	.word w_EXIT
n_DU_lt:
	.byte $83,"DU",'<'|$80
	.word n_U_dot_R
w_DU_lt:
	.word L573E
L573E:
	sec
	lda $04,x
	sbc $00,x
	lda $05,x
	sbc $01,x
	lda $06,x
	sbc $02,x
	lda $07,x
	sbc $03,x
	bpl L5752
	dey
L5752:
	txa
	sec
	sbc #$06
	tax
	sty $00,x
	sty $01,x
	jmp L089B

n_DU_gt:
	.byte $83,"DU",'>'|$80
	.word n_DU_lt
w_DU_gt:
	.word DOCOL
	.word w_2SWAP
	.word w_DU_lt
	.word w_EXIT
n_DMAX:
	.byte $84,"DMA",'X'|$80
	.word n_DU_gt
w_DMAX:
	.word DOCOL
	.word w_2OVER
	.word w_2OVER
	.word w_D_lt
	.word w_0BRANCH
	.word .loword(t_5781 - *)
	.word w_2SWAP
t_5781:
	.word w_2DROP
	.word w_EXIT
n_DMIN:
	.byte $84,"DMI",'N'|$80
	.word n_DMAX
w_DMIN:
	.word DOCOL
	.word w_2OVER
	.word w_2OVER
	.word w_D_gt
	.word w_0BRANCH
	.word .loword(t_579A - *)
	.word w_2SWAP
t_579A:
	.word w_2DROP
	.word w_EXIT
n_2_at:
	.byte $82,"2",'@'|$80
	.word n_DMIN
w_2_at:
	.word DOCOL
	.word w_DUP
	.word w_at
	.word w_SWAP
	.word w_2_plus
	.word w_at
	.word w_EXIT
n_2_store:
	.byte $82,"2",'!'|$80
	.word n_2_at
w_2_store:
	.word DOCOL
	.word w_SWAP
	.word w_OVER
	.word w_2_plus
	.word w_store
	.word w_store
	.word w_EXIT
n_2CONSTANT:
	.byte $89,"2CONSTAN",'T'|$80
	.word n_2_store
w_2CONSTANT:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_SWAP
	.word w_comma
	.word w_comma
	.word w_DOES_gt
	.word w_2_at
	.word w_EXIT
n_0_dot:
	.byte $82,"0",'.'|$80
	.word n_2CONSTANT
w_0_dot:
	.word L1490
	.byte $DC,$57,$00,$00,$00,$00  ; \W....
n_2VARIABLE:
	.byte $89,"2VARIABL",'E'|$80
	.word n_0_dot
w_2VARIABLE:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_0_dot
	.word w_comma
	.word w_comma
	.word w_DOES_gt
	.word w_EXIT
n_D0_lt:
	.byte $83,"D0",'<'|$80
	.word n_2VARIABLE
w_D0_lt:
	.word L580F
L580F:
	lda $03,x
	bpl L5814
	dey
L5814:
	inx
	inx
	sty $00,x
	sty $01,x
	jmp L089B

n_M_plus:
	.byte $82,"M",'+'|$80
	.word n_D0_lt
w_M_plus:
	.word DOCOL
	.word w_S_gt_D
	.word w_D_plus
	.word w_EXIT
n_DSGN:
	.byte $84,"DSG",'N'|$80
	.word n_M_plus
w_DSGN:
	.word DOCOL
	.word w_2DUP
	.word w_D0_lt
	.word w_0BRANCH
	.word .loword(t_5843 - *)
	.word w_1__2
	.word w_1__2
	.word w_BRANCH
	.word .loword(t_5849 - *)
t_5843:
	.word w_D0_eq
	.word w_1
	.word w_M_plus
t_5849:
	.word w_EXIT
n_C_q:
	.byte $82,"C",'?'|$80
	.word n_DSGN
w_C_q:
	.word DOCOL
	.word w_C_at
	.word w_dot
	.word w_EXIT
n_D_q:
	.byte $82,"D",'?'|$80
	.word n_C_q
w_D_q:
	.word DOCOL
	.word w_2_at
	.word w_D_dot
	.word w_EXIT
n_U_q:
	.byte $82,"U",'?'|$80
	.word n_D_q
w_U_q:
	.word DOCOL
	.word w_at
	.word w_U_dot
	.word w_EXIT
n_H_dot:
	.byte $82,"H",'.'|$80
	.word n_U_q
w_H_dot:
	.word DOCOL
	.word w_BASE
	.word w_at
	.word w_HEX
	.word w_SWAP
	.word w_U_dot
	.word w_BASE
	.word w_store
	.word w_EXIT
n_H_q:
	.byte $82,"H",'?'|$80
	.word n_H_dot
w_H_q:
	.word DOCOL
	.word w_at
	.word w_H_dot
	.word w_EXIT
n_C_plus_store:
	.byte $83,"C+",'!'|$80
	.word n_H_q
w_C_plus_store:
	.word L589E
L589E:
	lda $02,x
	clc
	adc ($00,x)
	sta ($00,x)
	jmp L09B0

n_TRUE:
	.byte $84,"TRU",'E'|$80
	.word n_C_plus_store
w_TRUE:
	.word DOCON
	.word $FFFF
n_FALSE:
	.byte $85,"FALS",'E'|$80
	.word n_TRUE
w_FALSE:
	.word DOCON
	.word $0000
n_DUMP:
	.byte $84,"DUM",'P'|$80
	.word n_FALSE
w_DUMP:
	.word DOCOL
	.word w_BASE
	.word w_at
	.word w_gt_R
	.word w_HEX
	.word w_OVER
	.word w_plus
	.word w_SWAP
	.word w_DUP
	.word w_CR
	.word w_S_gt_D
	.word w_lt_num
	.word w_CLIT
	.byte $3A
	.word w_HOLD
	.word w_num
	.word w_num
	.word w_num
	.word w_num
	.word w_BL
	.word w_HOLD
	.word w_num_gt
	.word w_TYPE
	.word w_paren_DO_end
t_58F5:
	.word w_I
	.word w_C_at
	.word w_S_gt_D
	.word w_lt_num
	.word w_BL
	.word w_HOLD
	.word w_num
	.word w_num
	.word w_num_gt
	.word w_TYPE
	.word w_I
	.word w_CLIT
	.byte $07
	.word w_AND
	.word w_CLIT
	.byte $07
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_5944 - *)
	.word w_I_tick
	.word w_1__3
	.word w_I
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_5944 - *)
	.word w_I
	.word w_1_plus
	.word w_CR
	.word w_S_gt_D
	.word w_lt_num
	.word w_CLIT
	.byte $3A
	.word w_HOLD
	.word w_num
	.word w_num
	.word w_num
	.word w_num
	.word w_BL
	.word w_HOLD
	.word w_num_gt
	.word w_TYPE
t_5944:
	.word w_q_TERMINAL
	.word w_0BRANCH
	.word .loword(t_5956 - *)
	.word w_KEY
	.word w_3
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_5956 - *)
	.word w_LEAVE
t_5956:
	.word w_paren_LOOP_end
	.word .loword(t_58F5 - *)
	.word w_R_gt
	.word w_BASE
	.word w_store
	.word w_CR
	.word w_EXIT
n_CASE:
	.byte $C4,"CAS",'E'|$80
	.word n_DUMP
w_CASE:
	.word DOCOL
	.word w_q_COMP
	.word w_CSP
	.word w_at
	.word w_SP_at
	.word w_CSP
	.word w_store
	.word w_4
	.word w_EXIT
n_OF:
	.byte $C2,"O",'F'|$80
	.word n_CASE
w_OF:
	.word DOCOL
	.word w_4
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_OVER
	.word w_COMPILE
	.word w_eq
	.word w_COMPILE
	.word w_0BRANCH
	.word w_HERE
	.word w_0
	.word w_comma
	.word w_COMPILE
	.word w_DROP
	.word w_CLIT
	.byte $05
	.word w_EXIT
n_ENDOF:
	.byte $C5,"ENDO",'F'|$80
	.word n_OF
w_ENDOF:
	.word DOCOL
	.word w_CLIT
	.byte $05
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_BRANCH
	.word w_HERE
	.word w_0
	.word w_comma
	.word w_SWAP
	.word w_2
	.word w_THEN
	.word w_4
	.word w_EXIT
n_OTHERWISE:
	.byte $C9,"OTHERWIS",'E'|$80
	.word n_ENDOF
w_OTHERWISE:
	.word DOCOL
	.word w_4
	.word w_q_PAIRS
	.word w_COMPILE
	.word w_DROP
	.word w_CLIT
	.byte $05
	.word w_EXIT
n_ENDCASE:
	.byte $C7,"ENDCAS",'E'|$80
	.word n_OTHERWISE
w_ENDCASE:
	.word DOCOL
	.word w_DUP
	.word w_4
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_5A00 - *)
	.word w_COMPILE
	.word w_DROP
	.word w_DROP
	.word w_CLIT
	.byte $05
t_5A00:
	.word w_CLIT
	.byte $05
	.word w_q_PAIRS
t_5A05:
	.word w_SP_at
	.word w_CSP
	.word w_at
	.word w_eq
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_5A1B - *)
	.word w_2
	.word w_THEN
	.word w_BRANCH
	.word .loword(t_5A05 - *)
t_5A1B:
	.word w_CSP
	.word w_store
	.word w_EXIT
n_LOAD_FROM:
	.byte $89,"LOAD-FRO",'M'|$80
	.word n_ENDCASE
w_LOAD_FROM:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_BOPEN
	.word w_q_DOSERROR
	.word w_FLUSH
	.word w_BLOCK_FILE
	.word w_DUP
	.word w_C_at
	.word w_gt_R
	.word w_C_store
	.word w_LOAD
	.word w_FLUSH
	.word w_BLOCK_FILE
	.word w_DUP
	.word w_C_at
	.word w_R_gt
	.word w_ROT
	.word w_C_store
	.word w_CLOSE
	.word w_q_DOSERROR
	.word w_EXIT
n_dollar_0:
	.byte $82,"$",'0'|$80
	.word n_LOAD_FROM
w_dollar_0:
	.word DOCOL
	.word w_FIRST
	.word w_at
	.word w_EXIT
n_dollar_P:
	.byte $82,"$",'P'|$80
	.word n_dollar_0
w_dollar_P:
	.word DOVAR
	.byte $F0,$A1                  ; p!
n_dollar_P_store:
	.byte $83,"$P",'!'|$80
	.word n_dollar_P
w_dollar_P_store:
	.word DOCOL
	.word w_dollar_0
	.word w_dollar_P
	.word w_store
	.word w_EXIT
n_dollar_P_at:
	.byte $83,"$P",'@'|$80
	.word n_dollar_P_store
w_dollar_P_at:
	.word DOCOL
	.word w_dollar_P
	.word w_at
	.word w_EXIT
n_dollar_MEMAVAIL:
	.byte $89,"$MEMAVAI",'L'|$80
	.word n_dollar_P_at
w_dollar_MEMAVAIL:
	.word DOCOL
	.word w_dollar_P_at
	.word w_PAD
	.word w_LIT
	.word $0100
	.word w_plus
	.word w_dash
	.word w_EXIT
n_dollar_CHECK:
	.byte $86,"$CHEC",'K'|$80
	.word n_dollar_MEMAVAIL
w_dollar_CHECK:
	.word DOCOL
	.word w_dollar_P_at
	.word w_dollar_0
	.word w_eq
	.word w_paren_ABORT_quote_end
	.byte 14,"? $STACK EMPTY"
	.word w_dollar_MEMAVAIL
	.word w_LIT
	.word $0101
	.word w_lt
	.word w_paren_ABORT_quote_end
	.byte 13,"? $STACK FULL"
	.word w_EXIT
n_dollar_at:
	.byte $82,"$",'@'|$80
	.word n_dollar_CHECK
w_dollar_at:
	.word DOCOL
	.word w_CLIT
	.byte $FF
	.word w_MIN
	.word w_DUP
	.word w_1_plus
	.word w_NEGATE
	.word w_dollar_P
	.word w_plus_store
	.word w_dollar_P_at
	.word w_OVER
	.word w_OVER
	.word w_C_store
	.word w_1_plus
	.word w_ROT
	.word w_SWAP
	.word w_ROT
	.word w_CMOVE
	.word w_EXIT
n_dollar_LEN:
	.byte $84,"$LE",'N'|$80
	.word n_dollar_at
w_dollar_LEN:
	.word DOCOL
	.word w_dollar_P_at
	.word w_C_at
	.word w_EXIT
n_dollar_DUP:
	.byte $84,"$DU",'P'|$80
	.word n_dollar_LEN
w_dollar_DUP:
	.word DOCOL
	.word w_dollar_P_at
	.word w_DUP
	.word w_1_plus
	.word w_SWAP
	.word w_C_at
	.word w_dollar_at
	.word w_EXIT
n_dollar_DROP:
	.byte $85,"$DRO",'P'|$80
	.word n_dollar_DUP
w_dollar_DROP:
	.word DOCOL
	.word w_dollar_P_at
	.word w_dollar_LEN
	.word w_plus
	.word w_1_plus
	.word w_dollar_P
	.word w_store
	.word w_EXIT
n_dollar_dot:
	.byte $82,"$",'.'|$80
	.word n_dollar_DROP
w_dollar_dot:
	.word DOCOL
	.word w_dollar_P_at
	.word w_DUP
	.word w_1_plus
	.word w_SWAP
	.word w_C_at
	.word w_TYPE
	.word w_dollar_DROP
	.word w_EXIT
n_dollar_store:
	.byte $82,"$",'!'|$80
	.word n_dollar_dot
w_dollar_store:
	.word DOCOL
	.word w_dollar_P_at
	.word w_DUP
	.word w_1_plus
	.word w_SWAP
	.word w_C_at
	.word w_ROT
	.word w_SWAP
	.word w_CMOVE
	.word w_dollar_DROP
	.word w_EXIT
n_paren_quote_end:
	.byte $83,"(",$22,')'|$80
	.word n_dollar_store
w_paren_quote_end:
	.word DOCOL
	.word w_R_at
	.word w_DUP
	.word w_1_plus
	.word w_SWAP
	.word w_C_at
	.word w_DUP
	.word w_1_plus
	.word w_R_gt
	.word w_plus
	.word w_gt_R
	.word w_dollar_at
	.word w_EXIT
	.byte $00                      ; .
n_quote:
	.byte $C1,'"'|$80
	.word n_paren_quote_end
w_quote:
	.word DOCOL
	.word w_CLIT
	.byte $22
	.word w_STATE
	.word w_at
	.word w_0BRANCH
	.word .loword(t_5BC1 - *)
	.word w_COMPILE
	.word w_paren_quote_end
	.word w_WORD
	.word w_C_at
	.word w_1_plus
	.word w_ALLOT
	.word w_BRANCH
	.word .loword(t_5BC7 - *)
t_5BC1:
	.word w_WORD
	.word w_COUNT
	.word w_dollar_at
t_5BC7:
	.word w_EXIT
n_dollar_INPUT:
	.byte $86,"$INPU",'T'|$80
	.word n_quote
w_dollar_INPUT:
	.word DOCOL
	.word w_PAD
	.word w_DUP
	.word w_CLIT
	.byte $FF
	.word w_EXPECT
	.word w_SPAN
	.word w_at
	.word w_dollar_at
	.word w_EXIT
n_dollar_VARIABLE:
	.byte $89,"$VARIABL",'E'|$80
	.word n_dollar_INPUT
w_dollar_VARIABLE:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_DUP
	.word w_C_comma
	.word w_0
	.word w_C_comma
	.word w_HERE
	.word w_OVER
	.word w_BLANK
	.word w_ALLOT
	.word w_DOES_gt
	.word w_1_plus
	.word w_EXIT
n_dollar_VARSIZE:
	.byte $88,"$VARSIZ",'E'|$80
	.word n_dollar_VARIABLE
w_dollar_VARSIZE:
	.word DOCOL
	.word w_1__3
	.word w_C_at
	.word w_EXIT
n_dollar_VAR_at:
	.byte $85,"$VAR",'@'|$80
	.word n_dollar_VARSIZE
w_dollar_VAR_at:
	.word DOCOL
	.word w_COUNT
	.word w_dollar_at
	.word w_EXIT
n_dollar_VAR_store:
	.byte $85,"$VAR",'!'|$80
	.word n_dollar_VAR_at
w_dollar_VAR_store:
	.word DOCOL
	.word w_dollar_CHECK
	.word w_DUP
	.word w_DUP
	.word w_dollar_VARSIZE
	.word w_dollar_LEN
	.word w_MIN
	.word w_DUP
	.word w_ROT
	.word w_C_store
	.word w_dollar_P_at
	.word w_1_plus
	.word w_ROT
	.word w_1_plus
	.word w_ROT
	.word w_CMOVE
	.word w_dollar_DROP
	.word w_EXIT
n_dollar_SWAP:
	.byte $85,"$SWA",'P'|$80
	.word n_dollar_VAR_store
w_dollar_SWAP:
	.word DOCOL
	.word w_dollar_LEN
	.word w_PAD
	.word w_dollar_store
	.word w_dollar_LEN
	.word w_OVER
	.word w_PAD
	.word w_plus
	.word w_DUP
	.word w_dollar_store
	.word w_ROT
	.word w_PAD
	.word w_SWAP
	.word w_dollar_at
	.word w_SWAP
	.word w_dollar_at
	.word w_EXIT
n_dollar_plus:
	.byte $82,"$",'+'|$80
	.word n_dollar_SWAP
w_dollar_plus:
	.word DOCOL
	.word w_dollar_LEN
	.word w_DUP
	.word w_dollar_P_at
	.word w_plus
	.word w_1_plus
	.word w_C_at
	.word w_DUP
	.word w_PAD
	.word w_plus
	.word w_dollar_store
	.word w_PAD
	.word w_dollar_store
	.word w_plus
	.word w_PAD
	.word w_SWAP
	.word w_dollar_at
	.word w_EXIT
n_dollar_OVER:
	.byte $85,"$OVE",'R'|$80
	.word n_dollar_plus
w_dollar_OVER:
	.word DOCOL
	.word w_dollar_LEN
	.word w_DUP
	.word w_dollar_P_at
	.word w_plus
	.word w_1_plus
	.word w_DUP
	.word w_C_at
	.word w_SWAP
	.word w_1_plus
	.word w_SWAP
	.word w_dollar_at
	.word w_DROP
	.word w_EXIT
n_MID_dollar:
	.byte $84,"MID",'$'|$80
	.word n_dollar_OVER
w_MID_dollar:
	.word DOCOL
	.word w_dollar_LEN
	.word w_PAD
	.word w_dollar_store
	.word w_ROT
	.word w_0
	.word w_MAX
	.word w_OVER
	.word w_MIN
	.word w_gt_R
	.word w_SWAP
	.word w_R_at
	.word w_plus
	.word w_MIN
	.word w_R_at
	.word w_dash
	.word w_R_gt
	.word w_PAD
	.word w_plus
	.word w_SWAP
	.word w_dollar_at
	.word w_EXIT
n_LEFT_dollar:
	.byte $85,"LEFT",'$'|$80
	.word n_MID_dollar
w_LEFT_dollar:
	.word DOCOL
	.word w_0
	.word w_SWAP
	.word w_MID_dollar
	.word w_EXIT
n_RIGHT_dollar:
	.byte $86,"RIGHT",'$'|$80
	.word n_LEFT_dollar
w_RIGHT_dollar:
	.word DOCOL
	.word w_dollar_LEN
	.word w_SWAP
	.word w_dash
	.word w_dollar_LEN
	.word w_MID_dollar
	.word w_EXIT
n_NULL_dollar:
	.byte $85,"NULL",'$'|$80
	.word n_RIGHT_dollar
w_NULL_dollar:
	.word DOCOL
	.word w_1__2
	.word w_dollar_P
	.word w_plus_store
	.word w_0
	.word w_dollar_P_at
	.word w_C_store
	.word w_EXIT
n_CHR_dollar:
	.byte $84,"CHR",'$'|$80
	.word n_NULL_dollar
w_CHR_dollar:
	.word DOCOL
	.word w_PAD
	.word w_C_store
	.word w_PAD
	.word w_1
	.word w_dollar_at
	.word w_EXIT
n_dollar_ASC:
	.byte $84,"$AS",'C'|$80
	.word n_CHR_dollar
w_dollar_ASC:
	.word DOCOL
	.word w_dollar_LEN
	.word w_0BRANCH
	.word .loword(t_5D73 - *)
	.word w_dollar_P_at
	.word w_1_plus
	.word w_C_at
	.word w_BRANCH
	.word .loword(t_5D75 - *)
t_5D73:
	.word w_0
t_5D75:
	.word w_EXIT
n_dollar_GETCHAR:
	.byte $88,"$GETCHA",'R'|$80
	.word n_dollar_ASC
w_dollar_GETCHAR:
	.word DOCOL
	.word w_dollar_CHECK
	.word w_dollar_LEN
	.word w_0BRANCH
	.word .loword(t_5DA6 - *)
	.word w_dollar_ASC
	.word w_1__2
	.word w_dollar_P_at
	.word w_C_plus_store
	.word w_dollar_P_at
	.word w_1_plus
	.word w_DUP
	.word w_1_plus
	.word w_SWAP
	.word w_dollar_LEN
	.word w_CMOVE
	.word w_BRANCH
	.word .loword(t_5DA8 - *)
t_5DA6:
	.word w_1__2
t_5DA8:
	.word w_EXIT
n_dollar_PUTCHAR:
	.byte $88,"$PUTCHA",'R'|$80
	.word n_dollar_GETCHAR
w_dollar_PUTCHAR:
	.word DOCOL
	.word w_dollar_CHECK
	.word w_dollar_LEN
	.word w_CLIT
	.byte $FF
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_5DCA - *)
	.word w_DROP
	.word w_BRANCH
	.word .loword(t_5DD8 - *)
t_5DCA:
	.word w_1
	.word w_dollar_P_at
	.word w_C_plus_store
	.word w_dollar_P_at
	.word w_dollar_LEN
	.word w_plus
	.word w_C_store
t_5DD8:
	.word w_EXIT
n_dollar_eq:
	.byte $82,"$",'='|$80
	.word n_dollar_PUTCHAR
w_dollar_eq:
	.word DOCOL
	.word w_dollar_LEN
	.word w_PAD
	.word w_dollar_store
	.word w_dollar_LEN
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_5E07 - *)
	.word w_DUP
	.word w_PAD
	.word w_plus
	.word w_DUP
	.word w_dollar_store
	.word w_SWAP
	.word w_PAD
	.word w_TEXT
	.word w_0_eq
	.word w_BRANCH
	.word .loword(t_5E0D - *)
t_5E07:
	.word w_DROP
	.word w_dollar_DROP
	.word w_0
t_5E0D:
	.word w_EXIT
n_dollar_gt_UD:
	.byte $85,"$->U",'D'|$80
	.word n_dollar_eq
w_dollar_gt_UD:
	.word DOCOL
	.word w_dollar_LEN
	.word w_PAD
	.word w_dollar_store
	.word w_BL
	.word w_PAD
	.word w_ROT
	.word w_plus
	.word w_C_store
	.word w_0_dot
	.word w_PAD
	.word w_1__3
	.word w_CONVERT
	.word w_DROP
	.word w_EXIT
n_dollar_gt_D:
	.byte $84,"$->",'D'|$80
	.word n_dollar_gt_UD
w_dollar_gt_D:
	.word DOCOL
	.word w_dollar_ASC
	.word w_CLIT
	.byte $2D
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_5E55 - *)
	.word w_dollar_GETCHAR
	.word w_DROP
	.word w_dollar_gt_UD
	.word w_DNEGATE
	.word w_BRANCH
	.word .loword(t_5E57 - *)
t_5E55:
	.word w_dollar_gt_UD
t_5E57:
	.word w_EXIT
n_D_gt_dollar:
	.byte $84,"D->",'$'|$80
	.word n_dollar_gt_D
w_D_gt_dollar:
	.word DOCOL
	.word w_SWAP
	.word w_OVER
	.word w_DABS
	.word w_lt_num
	.word w_num_S
	.word w_SIGN
	.word w_num_gt
	.word w_dollar_at
	.word w_EXIT
n_dollar_gt_S:
	.byte $84,"$->",'S'|$80
	.word n_D_gt_dollar
w_dollar_gt_S:
	.word DOCOL
	.word w_dollar_gt_D
	.word w_DROP
	.word w_EXIT
n_S_gt_dollar:
	.byte $84,"S->",'$'|$80
	.word n_dollar_gt_S
w_S_gt_dollar:
	.word DOCOL
	.word w_S_gt_D
	.word w_D_gt_dollar
	.word w_EXIT
n_dollar_POS:
	.byte $84,"$PO",'S'|$80
	.word n_S_gt_dollar
w_dollar_POS:
	.word DOCOL
	.word w_dollar_LEN
	.word w_PAD
	.word w_dollar_store
	.word w_dollar_LEN
	.word w_2DUP
	.word w_gt
	.word w_0BRANCH
	.word .loword(t_5EB5 - *)
	.word w_DROP
	.word w_DROP
	.word w_0
	.word w_BRANCH
	.word .loword(t_5EFF - *)
t_5EB5:
	.word w_OVER
	.word w_PAD
	.word w_plus
	.word w_DUP
	.word w_dollar_store
	.word w_ROT
	.word w_ROT
	.word w_OVER
	.word w_dash
	.word w_1_plus
	.word w_0
	.word w_paren_DO_end
t_5ECD:
	.word w_OVER
	.word w_I
	.word w_plus
	.word w_OVER
	.word w_PAD
	.word w_TEXT
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_5EE5 - *)
	.word w_I
	.word w_1__2
	.word w_LEAVE
t_5EE5:
	.word w_paren_LOOP_end
	.word .loword(t_5ECD - *)
	.word w_1_plus
	.word w_0BRANCH
	.word .loword(t_5EF7 - *)
	.word w_DROP
	.word w_1__2
	.word w_BRANCH
	.word .loword(t_5EFF - *)
t_5EF7:
	.word w_gt_R
	.word w_DROP
	.word w_DROP
	.word w_R_gt
t_5EFF:
	.word w_EXIT
n_dollar_CONSTANT:
	.byte $89,"$CONSTAN",'T'|$80
	.word n_dollar_POS
w_dollar_CONSTANT:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_dollar_LEN
	.word w_DUP
	.word w_C_comma
	.word w_HERE
	.word w_dollar_store
	.word w_ALLOT
	.word w_DOES_gt
	.word w_DUP
	.word w_1_plus
	.word w_SWAP
	.word w_C_at
	.word w_dollar_at
	.word w_EXIT
n_STRING_dollar:
	.byte $87,"STRING",'$'|$80
	.word n_dollar_CONSTANT
w_STRING_dollar:
	.word DOCOL
	.word w_PAD
	.word w_3
	.word w_PICK
	.word w_ROT
	.word w_FILL
	.word w_PAD
	.word w_SWAP
	.word w_dollar_at
	.word w_EXIT
n_SPACE_dollar:
	.byte $86,"SPACE",'$'|$80
	.word n_STRING_dollar
w_SPACE_dollar:
	.word DOCOL
	.word w_BL
	.word w_STRING_dollar
	.word w_EXIT
n_dollar_WORD:
	.byte $85,"$WOR",'D'|$80
	.word n_SPACE_dollar
w_dollar_WORD:
	.word DOCOL
	.word w_WORD
	.word w_COUNT
	.word w_dollar_at
	.word w_EXIT
n_PR_num:
	.byte $83,"PR",'#'|$80
	.word n_dollar_WORD
w_PR_num:
	.word DOCOL
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_5F95 - *)
	.word w_DUP
	.word w_CLIT
	.byte $08
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_5F91 - *)
	.word w_LIT
	.word $0100
	.word w_star
	.word w_LIT
	.word $C000
	.word w_plus
t_5F91:
	.word w_BRANCH
	.word .loword(t_5F99 - *)
t_5F95:
	.word w_LIT
	.word $FDF0
t_5F99:
	.word w_CLIT
	.byte $36
	.word w_store
	.word w_EXIT
n_IN_num:
	.byte $83,"IN",'#'|$80
	.word n_PR_num
w_IN_num:
	.word DOCOL
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_5FC9 - *)
	.word w_DUP
	.word w_CLIT
	.byte $08
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_5FC5 - *)
	.word w_LIT
	.word $0100
	.word w_star
	.word w_LIT
	.word $C000
	.word w_plus
t_5FC5:
	.word w_BRANCH
	.word .loword(t_5FCD - *)
t_5FC9:
	.word w_LIT
	.word $FD1B
t_5FCD:
	.word w_CLIT
	.byte $38
	.word w_store
	.word w_EXIT
n_TEXT__2:
	.byte $84,"TEX",'T'|$80
	.word n_IN_num
w_TEXT__2:
	.word DOCOL
	.word w_LIT
	.word $FB33
	.word w_CALL
	.word w_EXIT
n_WINDOW:
	.byte $86,"WINDO",'W'|$80
	.word n_TEXT__2
w_WINDOW:
	.word DOCOL
	.word w_CLIT
	.byte $23
	.word w_C_store
	.word w_CLIT
	.byte $22
	.word w_C_store
	.word w_CLIT
	.byte $21
	.word w_C_store
	.word w_CLIT
	.byte $20
	.word w_C_store
	.word w_EXIT
n_INVERSE:
	.byte $87,"INVERS",'E'|$80
	.word n_WINDOW
w_INVERSE:
	.word DOCOL
	.word w_CLIT
	.byte $3F
	.word w_CLIT
	.byte $32
	.word w_C_store
	.word w_EXIT
n_NORMAL:
	.byte $86,"NORMA",'L'|$80
	.word n_INVERSE
w_NORMAL:
	.word DOCOL
	.word w_CLIT
	.byte $FF
	.word w_CLIT
	.byte $32
	.word w_C_store
	.word w_EXIT
n_q_KEY:
	.byte $84,"?KE",'Y'|$80
	.word n_NORMAL
w_q_KEY:
	.word DOCOL
	.word w_LIT
	.word $C000
	.word w_C_at
	.word w_CLIT
	.byte $7F
	.word w_gt
	.word w_EXIT
n_PDL:
	.byte $83,"PD",'L'|$80
	.word n_q_KEY
w_PDL:
	.word DOCOL
	.word w_XREG
	.word w_C_store
	.word w_LIT
	.word $FB1E
	.word w_CALL
	.word w_YREG
	.word w_C_at
	.word w_EXIT
n_BUTTON:
	.byte $86,"BUTTO",'N'|$80
	.word n_PDL
w_BUTTON:
	.word DOCOL
	.word w_LIT
	.word $C061
	.word w_plus
	.word w_C_at
	.word w_CLIT
	.byte $7F
	.word w_gt
	.word w_EXIT
n_TWEAK:
	.byte $85,"TWEA",'K'|$80
	.word n_BUTTON
w_TWEAK:
	.word L6083
L6083:
	lda ($00,x)
	jmp L09B2

n_BASES:
	.byte $85,"BASE",'S'|$80
	.word n_TWEAK
w_BASES:
	.word DOVAR
	.byte $00,$04,$80,$04,$00,$05,$80,$05 ; ........
	.byte $00,$06,$80,$06,$00,$07,$80,$07 ; ........
	.byte $28,$04,$A8,$04,$28,$05,$A8,$05 ; (.(.(.(.
	.byte $28,$06,$A8,$06,$28,$07,$A8,$07 ; (.(.(.(.
	.byte $50,$04,$D0,$04,$50,$05,$D0,$05 ; P.P.P.P.
	.byte $50,$06,$D0,$06,$50,$07,$D0,$07 ; P.P.P.P.
n_BCALC:
	.byte $85,"BCAL",'C'|$80
	.word n_BASES
w_BCALC:
	.word DOCOL
	.word w_0
	.word w_MAX
	.word w_CLIT
	.byte $17
	.word w_MIN
	.word w_DUP
	.word w_plus
	.word w_BASES
	.word w_plus
	.word w_at
	.word w_EXIT
n_HOME:
	.byte $84,"HOM",'E'|$80
	.word n_BCALC
w_HOME:
	.word DOCOL
	.word w_LIT
	.word $FC58
	.word w_CALL
	.word w_EXIT
n_CH:
	.byte $82,"C",'H'|$80
	.word n_HOME
w_CH:
	.word DOCON
	.word $0024
n_CV:
	.byte $82,"C",'V'|$80
	.word n_CH
w_CV:
	.word DOCON
	.word $0025
n_BASEL:
	.byte $85,"BASE",'L'|$80
	.word n_CV
w_BASEL:
	.word DOCON
	.word $0028
n_MASKMOVE:
	.byte $88,"MASKMOV",'E'|$80
	.word n_BASEL
w_MASKMOVE:
	.word L611D
L611D:
	inx
	inx
	inx
	inx
	lda #$03
	jsr L08C6
L6126:
	cpy $03
	bne L6131
	dec $04
	bpl L6131
	jmp L089B

L6131:
	lda ($07),y
	and $FFF8,x
	ora $FFF6,x
	sta ($05),y
	iny
	bne L6126
	inc $08
	inc $06
	jmp L6126

n_HTAB:
	.byte $84,"HTA",'B'|$80
	.word n_MASKMOVE
w_HTAB:
	.word DOCOL
	.word w_CH
	.word w_C_store
	.word w_EXIT
n_VTAB:
	.byte $84,"VTA",'B'|$80
	.word n_HTAB
w_VTAB:
	.word DOCOL
	.word w_DUP
	.word w_CV
	.word w_C_store
	.word w_BCALC
	.word w_BASEL
	.word w_store
	.word w_EXIT
n_VHTAB:
	.byte $85,"VHTA",'B'|$80
	.word n_VTAB
w_VHTAB:
	.word DOCOL
	.word w_HTAB
	.word w_VTAB
	.word w_EXIT
n_BLK_gt_SCR:
	.byte $87,"BLK>SC",'R'|$80
	.word n_VHTAB
w_BLK_gt_SCR:
	.word DOCOL
	.word w_BLOCK
	.word w_CLIT
	.byte $18
	.word w_0
	.word w_paren_DO_end
t_6190:
	.word w_DUP
	.word w_I
	.word w_BCALC
	.word w_CLIT
	.byte $28
	.word w_CLIT
	.byte $FF
	.word w_CLIT
	.byte $80
	.word w_MASKMOVE
	.word w_CLIT
	.byte $28
	.word w_plus
	.word w_paren_LOOP_end
	.word .loword(t_6190 - *)
	.word w_DROP
	.word w_EXIT
n_SCR_gt_BLK:
	.byte $87,"SCR>BL",'K'|$80
	.word n_BLK_gt_SCR
w_SCR_gt_BLK:
	.word DOCOL
	.word w_BLOCK
	.word w_CLIT
	.byte $18
	.word w_0
	.word w_paren_DO_end
t_61C3:
	.word w_I
	.word w_BCALC
	.word w_OVER
	.word w_CLIT
	.byte $28
	.word w_CLIT
	.byte $7F
	.word w_0
	.word w_MASKMOVE
	.word w_CLIT
	.byte $28
	.word w_plus
	.word w_paren_LOOP_end
	.word .loword(t_61C3 - *)
	.word w_DROP
	.word w_EXIT
n_L:
	.byte $81,'L'|$80
	.word n_SCR_gt_BLK
w_L:
	.word DOCOL
	.word w_DUP
	.word w_SCR
	.word w_store
	.word w_BLK_gt_SCR
	.word w_CLIT
	.byte $16
	.word w_0
	.word w_VHTAB
	.word w_QUIT
	.word w_EXIT
n_EDITOR:
	.byte $86,"EDITO",'R'|$80
	.word n_L
w_EDITOR:
	.word L1490
	.byte $19,$1B,$81,$A0,$90,$66,$C5,$4D ; ... .fEM
n_BINDINGS:
	.byte $88,"BINDING",'S'|$80
	.word $1B2D
w_BINDINGS:
	.word DOVAR
	.byte $85,$12,$0C,$63,$9B,$66,$7B,$64 ; ...c.f{d
	.byte $ED,$63,$31,$66,$AF,$64,$85,$12 ; mc1f/d..
	.byte $0C,$63,$A8,$63,$85,$12,$CB,$65 ; .c(c..Ke
	.byte $F5,$64,$96,$63,$27,$65,$84,$65 ; ud.c'e.e
	.byte $4F,$65,$85,$12,$50,$66,$E7,$62 ; Oe..Pfgb
	.byte $85,$12,$E7,$62,$81,$66,$AC,$62 ; ..gb.f,b
	.byte $85,$12,$85,$12,$CE,$62,$4C,$64 ; ....NbLd
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
n_DOKEY:
	.byte $85,"DOKE",'Y'|$80
	.word n_BINDINGS
w_DOKEY:
	.word DOCOL
	.word w_DUP
	.word w_plus
	.word w_BINDINGS
	.word w_plus
	.word w_at
	.word w_EXECUTE
	.word w_EXIT
n_BINDTO:
	.byte $86,"BINDT",'O'|$80
	.word n_DOKEY
w_BINDTO:
	.word DOCOL
	.word w_tick
	.word w_CFA
	.word w_SWAP
	.word w_2_star
	.word w_BINDINGS
	.word w_plus
	.word w_store
	.word w_EXIT
n_BIND:
	.byte $84,"BIN",'D'|$80
	.word n_BINDTO
w_BIND:
	.word DOCOL
	.word w_paren_dot_quote_end
	.byte 3,"to "
	.word w_KEY
	.word w_DUP
	.word w_dot
	.word w_BINDTO
	.word w_CR
	.word w_EXIT
n_UP__2:
	.byte $82,"U",'P'|$80
	.word n_BIND
w_UP__2:
	.word DOCOL
	.word w_CV
	.word w_C_at
	.word w_1
	.word w_dash
	.word w_DUP
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_62C3 - *)
	.word w_CLIT
	.byte $18
	.word w_plus
t_62C3:
	.word w_VTAB
	.word w_EXIT
n_DOWN:
	.byte $84,"DOW",'N'|$80
	.word n_UP__2
w_DOWN:
	.word DOCOL
	.word w_CV
	.word w_C_at
	.word w_1_plus
	.word w_CLIT
	.byte $18
	.word w_MOD
	.word w_VTAB
	.word w_EXIT
n_RIGHT:
	.byte $85,"RIGH",'T'|$80
	.word n_DOWN
w_RIGHT:
	.word DOCOL
	.word w_CH
	.word w_C_at
	.word w_1_plus
	.word w_DUP
	.word w_CLIT
	.byte $27
	.word w_gt
	.word w_0BRANCH
	.word .loword(t_6301 - *)
	.word w_DOWN
	.word w_CLIT
	.byte $28
	.word w_dash
t_6301:
	.word w_HTAB
	.word w_EXIT
n_LEFT:
	.byte $84,"LEF",'T'|$80
	.word n_RIGHT
w_LEFT:
	.word DOCOL
	.word w_CH
	.word w_C_at
	.word w_1
	.word w_dash
	.word w_DUP
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_6325 - *)
	.word w_UP__2
	.word w_CLIT
	.byte $28
	.word w_plus
t_6325:
	.word w_HTAB
	.word w_EXIT
n_TOSCREEN:
	.byte $88,"TOSCREE",'N'|$80
	.word n_LEFT
w_TOSCREEN:
	.word DOCOL
	.word w_CLIT
	.byte $80
	.word w_OR
	.word w_BASEL
	.word w_at
	.word w_CH
	.word w_C_at
	.word w_plus
	.word w_C_store
	.word w_RIGHT
	.word w_EXIT
n_VHEDIT:
	.byte $86,"VHEDI",'T'|$80
	.word n_TOSCREEN
w_VHEDIT:
	.word DOCOL
	.word w_CLIT
	.byte $1A
	.word w_EMIT
	.word w_paren_dot_quote_end
	.byte 1,"1"
	.word w_CLIT
	.byte $11
	.word w_EMIT
	.word w_HOME
	.word w_VHTAB
	.word w_DUP
	.word w_SCR
	.word w_store
	.word w_BLK_gt_SCR
t_6370:
	.word w_0
	.word w_KEY
	.word w_DUP
	.word w_CLIT
	.byte $20
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_6385 - *)
	.word w_DOKEY
	.word w_BRANCH
	.word .loword(t_6387 - *)
t_6385:
	.word w_TOSCREEN
t_6387:
	.word w_0BRANCH
	.word .loword(t_6370 - *)
	.word w_EXIT
n_RETURN:
	.byte $86,"RETUR",'N'|$80
	.word n_VHEDIT
w_RETURN:
	.word DOCOL
	.word w_0
	.word w_HTAB
	.word w_DOWN
	.word w_EXIT
n_ICHAR:
	.byte $85,"ICHA",'R'|$80
	.word n_RETURN
w_ICHAR:
	.word DOCOL
	.word w_CH
	.word w_C_at
	.word w_CLIT
	.byte $27
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_63D2 - *)
	.word w_CH
	.word w_C_at
	.word w_CV
	.word w_C_at
	.word w_BCALC
	.word w_plus
	.word w_DUP
	.word w_1_plus
	.word w_CLIT
	.byte $27
	.word w_CH
	.word w_C_at
	.word w_dash
	.word w_CMOVE_gt
t_63D2:
	.word w_CLIT
	.byte $A0
	.word w_CV
	.word w_C_at
	.word w_BCALC
	.word w_CH
	.word w_C_at
	.word w_plus
	.word w_C_store
	.word w_EXIT
n_DCHAR:
	.byte $85,"DCHA",'R'|$80
	.word n_ICHAR
w_DCHAR:
	.word DOCOL
	.word w_CH
	.word w_C_at
	.word w_CLIT
	.byte $27
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_6419 - *)
	.word w_CH
	.word w_C_at
	.word w_CV
	.word w_C_at
	.word w_BCALC
	.word w_plus
	.word w_DUP
	.word w_1_plus
	.word w_SWAP
	.word w_CLIT
	.byte $27
	.word w_CH
	.word w_C_at
	.word w_dash
	.word w_CMOVE
t_6419:
	.word w_CLIT
	.byte $A0
	.word w_CV
	.word w_C_at
	.word w_BCALC
	.word w_CLIT
	.byte $27
	.word w_plus
	.word w_C_store
	.word w_EXIT
n_BOTTOM:
	.byte $86,"BOTTO",'M'|$80
	.word n_DCHAR
w_BOTTOM:
	.word DOCOL
	.word w_CLIT
	.byte $17
	.word w_0
	.word w_VHTAB
	.word w_CR
	.word w_EXIT
n_ABORTSCR:
	.byte $88,"ABORTSC",'R'|$80
	.word n_BOTTOM
w_ABORTSCR:
	.word DOCOL
	.word w_KEY
	.word w_3
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_646D - *)
	.word w_BOTTOM
	.word w_paren_dot_quote_end
	.byte 12,"Edit aborted"
	.word w_CR
	.word w_1_plus
t_646D:
	.word w_EXIT
n_UPDATESCR:
	.byte $89,"UPDATESC",'R'|$80
	.word n_ABORTSCR
w_UPDATESCR:
	.word DOCOL
	.word w_SCR
	.word w_at
	.word w_SCR_gt_BLK
	.word w_UPDATE
	.word w_BOTTOM
	.word w_paren_dot_quote_end
	.byte 7,"Screen "
	.word w_SCR
	.word w_q
	.word w_paren_dot_quote_end
	.byte 7,"updated"
	.word w_CR
	.word w_1_plus
	.word w_EXIT
n_SAVESCR:
	.byte $87,"SAVESC",'R'|$80
	.word n_UPDATESCR
w_SAVESCR:
	.word DOCOL
	.word w_SCR
	.word w_at
	.word w_SCR_gt_BLK
	.word w_UPDATE
	.word w_SAVE_BUFFERS
	.word w_BOTTOM
	.word w_paren_dot_quote_end
	.byte 7,"Screen "
	.word w_SCR
	.word w_q
	.word w_paren_dot_quote_end
	.byte 23,"updated & buffers saved"
	.word w_CR
	.word w_1_plus
	.word w_EXIT
n_LOADSCR:
	.byte $87,"LOADSC",'R'|$80
	.word n_SAVESCR
w_LOADSCR:
	.word DOCOL
	.word w_SAVESCR
	.word w_paren_dot_quote_end
	.byte 15,"Loading screen "
	.word w_SCR
	.word w_q
	.word w_CR
	.word w_DROP
	.word w_SCR
	.word w_at
	.word w_LOAD
	.word w_1
	.word w_EXIT
n_NEXTSCR:
	.byte $87,"NEXTSC",'R'|$80
	.word n_LOADSCR
w_NEXTSCR:
	.word DOCOL
	.word w_UPDATESCR
	.word w_SCR
	.word w_at
	.word w_1_plus
	.word w_DUP
	.word w_SCR
	.word w_store
	.word w_BLK_gt_SCR
	.word w_DROP
	.word w_0
	.word w_0
	.word w_0
	.word w_VHTAB
	.word w_EXIT
n_PREVSCR:
	.byte $87,"PREVSC",'R'|$80
	.word n_NEXTSCR
w_PREVSCR:
	.word DOCOL
	.word w_SCR
	.word w_at
	.word w_0BRANCH
	.word .loword(t_6575 - *)
	.word w_UPDATESCR
	.word w_1__2
	.word w_SCR
	.word w_plus_store
	.word w_SCR
	.word w_at
	.word w_BLK_gt_SCR
	.word w_DROP
	.word w_0
	.word w_0
	.word w_0
	.word w_VHTAB
	.word w_BRANCH
	.word .loword(t_657A - *)
t_6575:
	.word w_CLIT
	.byte $07
	.word w_EMIT
t_657A:
	.word w_EXIT
n_ILINE:
	.byte $85,"ILIN",'E'|$80
	.word n_PREVSCR
w_ILINE:
	.word DOCOL
	.word w_CV
	.word w_C_at
	.word w_CLIT
	.byte $17
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_65B3 - *)
	.word w_CV
	.word w_C_at
	.word w_CLIT
	.byte $17
	.word w_paren_DO_end
t_659C:
	.word w_I
	.word w_1
	.word w_dash
	.word w_BCALC
	.word w_I
	.word w_BCALC
	.word w_CLIT
	.byte $28
	.word w_CMOVE
	.word w_1__2
	.word w_paren_plus_LOOP_end
	.word .loword(t_659C - *)
t_65B3:
	.word w_CV
	.word w_C_at
	.word w_BCALC
	.word w_CLIT
	.byte $28
	.word w_CLIT
	.byte $A0
	.word w_FILL
	.word w_EXIT
n_DLINE:
	.byte $85,"DLIN",'E'|$80
	.word n_ILINE
w_DLINE:
	.word DOCOL
	.word w_CV
	.word w_C_at
	.word w_CLIT
	.byte $17
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_65F6 - *)
	.word w_CLIT
	.byte $17
	.word w_CV
	.word w_C_at
	.word w_paren_DO_end
t_65E3:
	.word w_I
	.word w_1_plus
	.word w_BCALC
	.word w_I
	.word w_BCALC
	.word w_CLIT
	.byte $28
	.word w_CMOVE
	.word w_paren_LOOP_end
	.word .loword(t_65E3 - *)
t_65F6:
	.word w_CLIT
	.byte $17
	.word w_BCALC
	.word w_CLIT
	.byte $28
	.word w_CLIT
	.byte $A0
	.word w_FILL
	.word w_EXIT
n_dollar_STRLEN:
	.byte $87,"$STRLE",'N'|$80
	.word n_DLINE
w_dollar_STRLEN:
	.word DOCOL
	.word w_dollar_P_at
	.word w_dollar_0
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_6621 - *)
	.word w_dollar_LEN
	.word w_BRANCH
	.word .loword(t_6623 - *)
t_6621:
	.word w_0
t_6623:
	.word w_EXIT
n_ERASECHAR:
	.byte $89,"ERASECHA",'R'|$80
	.word n_dollar_STRLEN
w_ERASECHAR:
	.word DOCOL
	.word w_BASEL
	.word w_at
	.word w_CH
	.word w_C_at
	.word w_plus
	.word w_1
	.word w_dollar_at
	.word w_DCHAR
	.word w_EXIT
n_RESTCHAR:
	.byte $88,"RESTCHA",'R'|$80
	.word n_ERASECHAR
w_RESTCHAR:
	.word DOCOL
	.word w_dollar_STRLEN
	.word w_1
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_6665 - *)
	.word w_CLIT
	.byte $07
	.word w_EMIT
	.word w_BRANCH
	.word .loword(t_6673 - *)
t_6665:
	.word w_ICHAR
	.word w_BASEL
	.word w_at
	.word w_CH
	.word w_C_at
	.word w_plus
	.word w_dollar_store
t_6673:
	.word w_EXIT
n_ERASELINE:
	.byte $89,"ERASELIN",'E'|$80
	.word n_RESTCHAR
w_ERASELINE:
	.word DOCOL
	.word w_BASEL
	.word w_at
	.word w_CLIT
	.byte $28
	.word w_dollar_at
	.word w_DLINE
	.word w_EXIT
n_RESTLINE:
	.byte $88,"RESTLIN",'E'|$80
	.word n_ERASELINE
w_RESTLINE:
	.word DOCOL
	.word w_dollar_STRLEN
	.word w_CLIT
	.byte $28
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_66B1 - *)
	.word w_CLIT
	.byte $07
	.word w_EMIT
	.word w_BRANCH
	.word .loword(t_66B9 - *)
t_66B1:
	.word w_ILINE
	.word w_BASEL
	.word w_at
	.word w_dollar_store
t_66B9:
	.word w_EXIT
n_EDIT:
	.byte $84,"EDI",'T'|$80
	.word n_EDITOR
w_EDIT:
	.word DOCOL
	.word w_0
	.word w_0
	.word w_VHEDIT
	.word w_EXIT
n_WHERE:
	.byte $85,"WHER",'E'|$80
	.word n_EDIT
w_WHERE:
	.word DOCOL
	.word w_ERRBLK
	.word w_at
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_66F1 - *)
	.word w_ERR_gt_IN
	.word w_at
	.word w_CLIT
	.byte $28
	.word w_slash_MOD
	.word w_SWAP
	.word w_VHEDIT
	.word w_BRANCH
	.word .loword(t_66FC - *)
t_66F1:
	.word w_paren_dot_quote_end
	.byte 8,"No error"
t_66FC:
	.word w_EXIT
n_WHERE4:
	.byte $86,"WHERE",'4'|$80
	.word n_WHERE
w_WHERE4:
	.word DOCOL
	.word w_WHERE
	.word w_EXIT
n_SAVE_USER_AREA:
	.byte $8E,"SAVE-USER-ARE",'A'|$80
	.word n_WHERE4
w_SAVE_USER_AREA:
	.word DOCOL
	.word w_UAREA
	.word w_at
	.word w_CLIT
	.byte $0C
	.word w_plus_ORIGIN
	.word w_CLIT
	.byte $40
	.word w_CMOVE
	.word w_CURRENT
	.word w_at
	.word w_CLIT
	.byte $0C
	.word w_plus_ORIGIN
	.word w_store
	.word w_EXIT
n_FILENAME__2:
	.byte $88,"FILENAM",'E'|$80
	.word n_SAVE_USER_AREA
w_FILENAME__2:
	.word DOCOL
	.word w_CREATE
	.word w_BL
	.word w_WORD
	.word w_DROP
	.word w_CLIT
	.byte $23
	.word w_ALLOT
	.word w_EXIT
n_SAVE_FILE:
	.byte $89,"SAVE-FIL",'E'|$80
	.word n_FILENAME__2
w_SAVE_FILE:
	.word DOVAR
	.byte $0A                      ; .
	.byte "H19.SYSTEM                       "
	.byte $C5                      ; E
n_SAVE_SYSTEM:
	.byte $8B,"SAVE-SYSTE",'M'|$80
	.word n_SAVE_FILE
w_SAVE_SYSTEM:
	.word DOCOL
	.word w_SAVE_USER_AREA
	.word w_SAVE_FILE
	.word w_DESTROY
	.word w_DROP
	.word w_SAVE_FILE
	.word w_CLIT
	.byte $C3
	.word w_CLIT
	.byte $FF
	.word w_SERIAL_NUMBER
	.word w_at
	.word w_1
	.word w_CREATE__2
	.word w_q_DOSERROR
	.word w_SAVE_FILE
	.word w_BOPEN
	.word w_q_DOSERROR
	.word w_DUP
	.word w_LIT
	.word $0800
	.word w_LIT
	.word $2000
	.word w_WRITE
	.word w_q_DOSERROR
	.word w_DROP
	.word w_DUP
	.word w_LIT
	.word $4000
	.word w_HERE
	.word w_OVER
	.word w_dash
	.word w_WRITE
	.word w_q_DOSERROR
	.word w_DROP
	.word w_CLOSE
	.word w_q_DOSERROR
	.word w_EXIT
n_IT:
	.byte $82,"I",'T'|$80
	.word n_SAVE_SYSTEM
w_IT:
	.word DOVAR
	.byte $00,$00                  ; ..
n_ISIT:
	.byte $84,"ISI",'T'|$80
	.word n_IT
w_ISIT:
	.word DOCOL
	.word w_CFA
	.word w_IT
	.word w_at
	.word w_eq
	.word w_EXIT
n_SHOW:
	.byte $84,"SHO",'W'|$80
	.word n_ISIT
w_SHOW:
	.word DOCOL
	.word w_tick
	.word w_0
	.word w_gt_R
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 2,": "
	.word w_DUP
	.word w_NFA
	.word w_ID_dot
	.word w_CR
t_681A:
	.word w_DUP
	.word w_at
	.word w_IT
	.word w_store
	.word w_LIT
	.word $08FB
	.word w_ISIT
	.word w_LIT
	.word $091A
	.word w_ISIT
	.word w_LIT
	.word $093D
	.word w_ISIT
	.word w_LIT
	.word $096D
	.word w_ISIT
	.word w_OR
	.word w_OR
	.word w_OR
	.word w_0BRANCH
	.word .loword(t_687F - *)
	.word w_R_at
	.word w_4
	.word w_dot_R
	.word w_SPACE
	.word w_IT
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_DUP
	.word w_2_plus
	.word w_at
	.word w_DUP
	.word w_dot
	.word w_R_at
	.word w_plus
	.word w_2_plus
	.word w_paren_dot_quote_end
	.byte 2,"->"
	.word w_dot
	.word w_4
	.word w_plus
	.word w_R_gt
	.word w_4
	.word w_plus
	.word w_gt_R
	.word w_CR
	.word w_BRANCH
	.word .loword(t_69CF - *)
t_687F:
	.word w_LIT
	.word $0883
	.word w_ISIT
	.word w_0BRANCH
	.word .loword(t_68B5 - *)
	.word w_R_at
	.word w_4
	.word w_dot_R
	.word w_SPACE
	.word w_IT
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_DUP
	.word w_2_plus
	.word w_at
	.word w_dot
	.word w_4
	.word w_plus
	.word w_R_gt
	.word w_4
	.word w_plus
	.word w_gt_R
	.word w_CR
	.word w_BRANCH
	.word .loword(t_69CF - *)
t_68B5:
	.word w_LIT
	.word $08C0
	.word w_ISIT
	.word w_0BRANCH
	.word .loword(t_68EB - *)
	.word w_R_at
	.word w_4
	.word w_dot_R
	.word w_SPACE
	.word w_IT
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_DUP
	.word w_2_plus
	.word w_C_at
	.word w_dot
	.word w_3
	.word w_plus
	.word w_R_gt
	.word w_3
	.word w_plus
	.word w_gt_R
	.word w_CR
	.word w_BRANCH
	.word .loword(t_69CF - *)
t_68EB:
	.word w_LIT
	.word $0C52
	.word w_ISIT
	.word w_LIT
	.word $1446
	.word w_ISIT
	.word w_OR
	.word w_0BRANCH
	.word .loword(t_6915 - *)
	.word w_R_gt
	.word w_4
	.word w_dot_R
	.word w_SPACE
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_CR
	.word w_0
	.word w_BRANCH
	.word .loword(t_69CF - *)
t_6915:
	.word w_LIT
	.word $13BF
	.word w_ISIT
	.word w_0BRANCH
	.word .loword(t_6953 - *)
	.word w_R_at
	.word w_4
	.word w_dot_R
	.word w_SPACE
	.word w_IT
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_NFA
	.word w_ID_dot
	.word w_DUP
	.word w_2_plus
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_4
	.word w_plus
	.word w_R_gt
	.word w_4
	.word w_plus
	.word w_gt_R
	.word w_CR
	.word w_BRANCH
	.word .loword(t_69CF - *)
t_6953:
	.word w_LIT
	.word $152D
	.word w_ISIT
	.word w_LIT
	.word $5B87
	.word w_ISIT
	.word w_LIT
	.word $557C
	.word w_ISIT
	.word w_OR
	.word w_OR
	.word w_0BRANCH
	.word .loword(t_69B3 - *)
	.word w_R_at
	.word w_4
	.word w_dot_R
	.word w_SPACE
	.word w_IT
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_DUP
	.word w_2_plus
	.word w_C_at
	.word w_DUP
	.word w_dot
	.word w_CLIT
	.byte $22
	.word w_EMIT
	.word w_OVER
	.word w_2_plus
	.word w_COUNT
	.word w_TYPE
	.word w_DUP
	.word w_R_gt
	.word w_plus
	.word w_3
	.word w_plus
	.word w_gt_R
	.word w_3
	.word w_plus
	.word w_plus
	.word w_CLIT
	.byte $22
	.word w_EMIT
	.word w_CR
	.word w_BRANCH
	.word .loword(t_69CF - *)
t_69B3:
	.word w_R_at
	.word w_4
	.word w_dot_R
	.word w_SPACE
	.word w_IT
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_ID_dot
	.word w_2_plus
	.word w_R_gt
	.word w_2_plus
	.word w_gt_R
	.word w_CR
t_69CF:
	.word w_q_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_681A - *)
	.word w_EXIT
n_PC:
	.byte $82,"P",'C'|$80
	.word n_SHOW
w_PC:
	.word DOVAR
	.byte $00,$00                  ; ..
n_RSAVE:
	.byte $85,"RSAV",'E'|$80
	.word n_PC
w_RSAVE:
	.word DOVAR
	.byte $00,$00                  ; ..
n_TRACED_WORD:
	.byte $8B,"TRACED-WOR",'D'|$80
	.word n_RSAVE
w_TRACED_WORD:
	.word DOVAR
	.byte $00,$00                  ; ..
n_DISPLAY:
	.byte $87,"DISPLA",'Y'|$80
	.word n_TRACED_WORD
w_DISPLAY:
	.word DOCOL
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 3," S="
	.word w_SP_at
	.word w_TOS
	.word w_at
	.word w_dash
	.word w_0BRANCH
	.word .loword(t_6A3A - *)
	.word w_SP_at
	.word w_2__2
	.word w_TOS
	.word w_at
	.word w_2__2
	.word w_paren_DO_end
t_6A2C:
	.word w_I
	.word w_at
	.word w_dot
	.word w_LIT
	.word $FFFE
	.word w_paren_plus_LOOP_end
	.word .loword(t_6A2C - *)
t_6A3A:
	.word w_CR
	.word w_PC
	.word w_at
	.word w_TRACED_WORD
	.word w_at
	.word w_DUP
	.word w_NFA
	.word w_ID_dot
	.word w_dash
	.word w_CLIT
	.byte $2B
	.word w_EMIT
	.word w_3
	.word w_dot_R
	.word w_CLIT
	.byte $3A
	.word w_EMIT
	.word w_SPACE
	.word w_PC
	.word w_at
	.word w_at
	.word w_2_plus
	.word w_NFA
	.word w_INVERSE
	.word w_ID_dot
	.word w_NORMAL
	.word w_EXIT
n_TRACE:
	.byte $85,"TRAC",'E'|$80
	.word n_DISPLAY
w_TRACE:
	.word DOCOL
	.word w_tick
	.word w_DUP
	.word w_TRACED_WORD
	.word w_store
	.word w_PC
	.word w_store
	.word w_R_gt
	.word w_RSAVE
	.word w_store
t_6A8A:
	.word w_DISPLAY
	.word w_PC
	.word w_at
	.word w_at
	.word w_2_plus
	.word w_2
	.word w_PC
	.word w_plus_store
	.word w_LIT
	.word $08FB
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6AB6 - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_at
	.word w_PC
	.word w_plus_store
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6AB6:
	.word w_LIT
	.word $091A
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6AE0 - *)
	.word w_DROP
	.word w_0BRANCH
	.word .loword(t_6AD2 - *)
	.word w_2
	.word w_PC
	.word w_plus_store
	.word w_BRANCH
	.word .loword(t_6ADC - *)
t_6AD2:
	.word w_PC
	.word w_at
	.word w_at
	.word w_PC
	.word w_plus_store
t_6ADC:
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6AE0:
	.word w_LIT
	.word $0883
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6AFE - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_at
	.word w_2
	.word w_PC
	.word w_plus_store
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6AFE:
	.word w_LIT
	.word $08C0
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6B1C - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_C_at
	.word w_1
	.word w_PC
	.word w_plus_store
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6B1C:
	.word w_LIT
	.word $0C52
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6B36 - *)
	.word w_DROP
	.word w_RSAVE
	.word w_at
	.word w_gt_R
	.word w_EXIT
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6B36:
	.word w_LIT
	.word $0C90
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6B4A - *)
	.word w_DROP
	.word w_R_gt
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6B4A:
	.word w_LIT
	.word $0C80
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6B5E - *)
	.word w_DROP
	.word w_gt_R
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6B5E:
	.word w_LIT
	.word $09A4
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6B76 - *)
	.word w_DROP
	.word w_SWAP
	.word w_gt_R
	.word w_gt_R
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6B76:
	.word w_LIT
	.word $093D
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6BAC - *)
	.word w_DROP
	.word w_R_gt
	.word w_1_plus
	.word w_gt_R
	.word w_I
	.word w_I_tick
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_6BA2 - *)
	.word w_PC
	.word w_at
	.word w_at
	.word w_PC
	.word w_plus_store
	.word w_BRANCH
	.word .loword(t_6BA8 - *)
t_6BA2:
	.word w_2
	.word w_PC
	.word w_plus_store
t_6BA8:
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6BAC:
	.word w_LIT
	.word $096D
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6BF2 - *)
	.word w_DROP
	.word w_R_gt
	.word w_OVER
	.word w_plus
	.word w_gt_R
	.word w_I_tick
	.word w_I
	.word w_ROT
	.word w_0_lt
	.word w_0BRANCH
	.word .loword(t_6BD4 - *)
	.word w_lt
	.word w_BRANCH
	.word .loword(t_6BD6 - *)
t_6BD4:
	.word w_gt
t_6BD6:
	.word w_0BRANCH
	.word .loword(t_6BE8 - *)
	.word w_PC
	.word w_at
	.word w_at
	.word w_PC
	.word w_plus_store
	.word w_BRANCH
	.word .loword(t_6BEE - *)
t_6BE8:
	.word w_2
	.word w_PC
	.word w_plus_store
t_6BEE:
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6BF2:
	.word w_LIT
	.word $557C
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6C20 - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_COUNT
	.word w_DUP
	.word w_1_plus
	.word w_PC
	.word w_plus_store
	.word w_TYPE
	.word w_0BRANCH
	.word .loword(t_6C1C - *)
	.word w_RSAVE
	.word w_at
	.word w_gt_R
	.word w_EXIT
t_6C1C:
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6C20:
	.word w_LIT
	.word $152D
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6C42 - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_COUNT
	.word w_DUP
	.word w_1_plus
	.word w_PC
	.word w_plus_store
	.word w_TYPE
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6C42:
	.word w_LIT
	.word $5B87
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6C66 - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_DUP
	.word w_COUNT
	.word w_DUP
	.word w_1_plus
	.word w_PC
	.word w_plus_store
	.word w_TYPE
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6C66:
	.word w_LIT
	.word $1446
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6C8C - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_LATEST
	.word w_gt_BODY
	.word w_CFA
	.word w_store
	.word w_RSAVE
	.word w_at
	.word w_gt_R
	.word w_EXIT
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6C8C:
	.word w_LIT
	.word $13BF
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_6CAC - *)
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_at
	.word w_comma
	.word w_2
	.word w_PC
	.word w_plus_store
	.word w_BRANCH
	.word .loword(t_6CB8 - *)
t_6CAC:
	.word w_DROP
	.word w_PC
	.word w_at
	.word w_2__2
	.word w_at
	.word w_EXECUTE
t_6CB8:
	.word w_BRANCH
	.word .loword(t_6A8A - *)
	.word w_EXIT
n_BANNER:
	.byte $86,"BANNE",'R'|$80
	.word n_TRACE
w_BANNER:
	.word DOCOL
	.word w_dot_VERSION
	.word w_paren_dot_quote_end
	.byte 14,"Serial number "
	.word w_DECIMAL
	.word w_SERIAL_NUMBER
	.word w_at
	.word w_dot
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 21,"(C) 1986 Don Hopkins."
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 20,"All rights reserved."
	.word w_CR
	.word w_HEX
	.word w_paren_dot_quote_end
	.byte 19,"Dictionary size = $"
	.word w_HERE
	.word w_LIT
	.word $0800
	.word w_dash
	.word w_U_dot
	.word w_CR
	.word w_MEMTOP
	.word w_HERE
	.word w_dash
	.word w_paren_dot_quote_end
	.byte 1,"$"
	.word w_U_dot
	.word w_paren_dot_quote_end
	.byte 14,"bytes free. ($"
	.word w_HERE
	.word w_U_dot
	.word w_paren_dot_quote_end
	.byte 4,".. $"
	.word w_MEMTOP
	.word w_0
	.word w_U_dot_R
	.word w_paren_dot_quote_end
	.byte 1,")"
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 12,"Block file: "
	.word w_BLOCK_FILE_NAME
	.word w_COUNT
	.word w_TYPE
	.word w_CR
	.word w_DECIMAL
	.word w_EXIT
n_PRINTER_SLOT:
	.byte $8C,"PRINTER-SLO",'T'|$80
	.word n_BANNER
w_PRINTER_SLOT:
	.word DOVAR
	.byte $01,$00                  ; ..
n_PRINTER:
	.byte $87,"PRINTE",'R'|$80
	.word n_PRINTER_SLOT
w_PRINTER:
	.word DOCOL
	.word w_PRINTER_SLOT
	.word w_at
	.word w_PR_num
	.word w_EXIT
n_SCREEN:
	.byte $86,"SCREE",'N'|$80
	.word n_PRINTER
w_SCREEN:
	.word DOCOL
	.word w_0
	.word w_PR_num
	.word w_EXIT
n_DREFNUM:
	.byte $87,"DREFNU",'M'|$80
	.word n_QUIT_SYSTEM
w_DREFNUM:
	.word DOVAR
	.byte $00,$00                  ; ..
n_ELEN:
	.byte $84,"ELE",'N'|$80
	.word n_DREFNUM
w_ELEN:
	.word DOVAR
	.byte $27,$00                  ; '.
n_EPERBLK:
	.byte $87,"EPERBL",'K'|$80
	.word n_ELEN
w_EPERBLK:
	.word DOVAR
	.byte $0D,$00                  ; ..
n_FCOUNT:
	.byte $86,"FCOUN",'T'|$80
	.word n_EPERBLK
w_FCOUNT:
	.word DOVAR
	.byte $03,$00                  ; ..
n_EPTR:
	.byte $84,"EPT","R",' '|$80
	.word n_FCOUNT
w_EPTR:
	.word DOVAR
	.byte $79,$00                  ; y.
n_BENTR:
	.byte $85,"BENT",'R'|$80
	.word n_EPTR
w_BENTR:
	.word DOVAR
	.byte $05,$00                  ; ..
n_AENTR:
	.byte $85,"AENT",'R'|$80
	.word n_BENTR
w_AENTR:
	.word DOVAR
	.byte $03,$00                  ; ..
n_DBUF:
	.byte $84,"DBU",'F'|$80
	.word n_AENTR
w_DBUF:
	.word DOVAR
	.byte $00,$00,$03,$00,$F3,$48,$31,$39 ; ....sH19
	.res 24, $00
	.byte $01,$00,$C3,$27,$0D,$03,$00,$06 ; ..C'....
	.byte $00,$18,$01              ; ...
	.byte "&PRODOS"
	.byte $00,$00,$00,$00,$00,$00,$00,$00 ; ........
	.byte $00,$FF,$08,$00,$1E,$00,$00,$3A ; .......:
	.byte $00,$00,$00,$00,$00,$00,$00,$21 ; .......!
	.byte $00,$20,$00,$00,$00,$00,$02,$00 ; . ......
	.byte "*BLOCKS.4TH"
	.byte $00,$00,$00,$00,$00,$04,$26,$00 ; ......&.
	.byte $47,$00,$00,$8C,$00,$00,$00,$00 ; G.......
	.byte $00,$00,$00,$23,$28,$00,$00,$00 ; ...#(...
	.byte $00,$00,$02,$00          ; ....
	.byte "*H19.SYSTEM"
	.byte $00,$00,$00,$00,$00,$FF,$6D,$00 ; ......m.
	.byte $3C,$00,$8E,$75,$00,$00,$00,$00 ; <..u....
	.byte $00,$00,$00,$E3,$3D,$00,$00,$00 ; ...c=...
	.byte $00,$00,$02,$00,$00,$00,$00,$00 ; ........
	.res 348, $00
	.byte $50,$F0                  ; Pp
n_NEXTDBLK:
	.byte $88,"NEXTDBL",'K'|$80
	.word n_DBUF
w_NEXTDBLK:
	.word DOCOL
	.word w_DREFNUM
	.word w_at
	.word w_DBUF
	.word w_LIT
	.word $0200
	.word w_READ
	.word w_q_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_7050 - *)
	.word w_LIT
	.word $0200
	.word w_eq
	.word w_0_eq
t_7050:
	.word w_EXIT
n_CLOSE_DIR:
	.byte $89,"CLOSE-DI",'R'|$80
	.word n_NEXTDBLK
w_CLOSE_DIR:
	.word DOCOL
	.word w_DREFNUM
	.word w_at
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_7074 - *)
	.word w_CLOSE
	.word w_DROP
	.word w_0
	.word w_DREFNUM
	.word w_store
t_7074:
	.word w_EXIT
n_THIS_ENTRY:
	.byte $8A,"THIS-ENTR",'Y'|$80
	.word n_CLOSE_DIR
w_THIS_ENTRY:
	.word DOCOL
	.word w_EPTR
	.word w_at
	.word w_DBUF
	.word w_plus
	.word w_EXIT
n_q_ENTRY:
	.byte $86,"?ENTR",'Y'|$80
	.word n_THIS_ENTRY
w_q_ENTRY:
	.word DOCOL
	.word w_THIS_ENTRY
	.word w_DUP
	.word w_C_at
	.word w_0BRANCH
	.word .loword(t_70B0 - *)
	.word w_1
	.word w_AENTR
	.word w_plus_store
	.word w_1__2
	.word w_BRANCH
	.word .loword(t_70B4 - *)
t_70B0:
	.word w_DROP
	.word w_0
t_70B4:
	.word w_EXIT
n_OPEN_DIR:
	.byte $88,"OPEN-DI",'R'|$80
	.word n_q_ENTRY
w_OPEN_DIR:
	.word DOCOL
	.word w_CLOSE_DIR
	.word w_BOPEN
	.word w_q_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_7118 - *)
	.word w_DREFNUM
	.word w_store
	.word w_NEXTDBLK
	.word w_q_DUP
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_7118 - *)
	.word w_DBUF
	.word w_CLIT
	.byte $23
	.word w_plus
	.word w_C_at
	.word w_ELEN
	.word w_store
	.word w_DBUF
	.word w_CLIT
	.byte $24
	.word w_plus
	.word w_C_at
	.word w_EPERBLK
	.word w_store
	.word w_DBUF
	.word w_CLIT
	.byte $25
	.word w_plus
	.word w_at
	.word w_FCOUNT
	.word w_store
	.word w_4
	.word w_EPTR
	.word w_store
	.word w_2
	.word w_BENTR
	.word w_store
	.word w_0
	.word w_AENTR
	.word w_store
	.word w_0
t_7118:
	.word w_EXIT
n_READ_DIR:
	.byte $88,"READ-DI",'R'|$80
	.word n_OPEN_DIR
w_READ_DIR:
	.word DOCOL
	.word w_AENTR
	.word w_at
	.word w_FCOUNT
	.word w_at
	.word w_lt
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_7189 - *)
	.word w_DROP
t_7139:
	.word w_BENTR
	.word w_at
	.word w_EPERBLK
	.word w_at
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_7175 - *)
	.word w_DREFNUM
	.word w_at
	.word w_DBUF
	.word w_LIT
	.word $0200
	.word w_READ
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_716D - *)
	.word w_DROP
	.word w_1
	.word w_BENTR
	.word w_store
	.word w_4
	.word w_EPTR
	.word w_store
	.word w_q_ENTRY
	.word w_BRANCH
	.word .loword(t_7171 - *)
t_716D:
	.word w_0
	.word w_1__2
t_7171:
	.word w_BRANCH
	.word .loword(t_7185 - *)
t_7175:
	.word w_ELEN
	.word w_at
	.word w_EPTR
	.word w_plus_store
	.word w_1
	.word w_BENTR
	.word w_plus_store
	.word w_q_ENTRY
t_7185:
	.word w_0BRANCH
	.word .loword(t_7139 - *)
t_7189:
	.word w_EXIT
n_CAT:
	.byte $83,"CA",'T'|$80
	.word n_SCREEN
w_CAT:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_C_at
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_71A5 - *)
	.word w_HERE
	.word w_GET_PREFIX
	.word w_DROP
t_71A5:
	.word w_CR
	.word w_HERE
	.word w_OPEN_DIR
	.word w_q_DOSERROR
	.word w_FCOUNT
	.word w_at
	.word w_dot
	.word w_paren_dot_quote_end
	.byte 9,"files in "
	.word w_HERE
	.word w_COUNT
	.word w_TYPE
	.word w_CR
t_71C7:
	.word w_READ_DIR
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_7204 - *)
	.word w_DUP
	.word w_CLIT
	.byte $13
	.word w_plus
	.word w_at
	.word w_CLIT
	.byte $05
	.word w_U_dot_R
	.word w_DUP
	.word w_SPACE
	.word w_COUNT
	.word w_CLIT
	.byte $0F
	.word w_AND
	.word w_TYPE
	.word w_CLIT
	.byte $10
	.word w_plus
	.word w_C_at
	.word w_CLIT
	.byte $0F
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_71FE - *)
	.word w_paren_dot_quote_end
	.byte 1,"/"
t_71FE:
	.word w_CR
	.word w_BRANCH
	.word .loword(t_71C7 - *)
t_7204:
	.word w_CLOSE_DIR
	.word w_EXIT
n_PRINT:
	.byte $85,"PRIN",'T'|$80
	.word n_CAT
w_PRINT:
	.word DOCOL
	.word w_CR
	.word w_BL
	.word w_WORD
	.word w_BOPEN
	.word w_q_DOSERROR
t_721C:
	.word w_DUP
	.word w_PAD
	.word w_FIRST
	.word w_at
	.word w_OVER
	.word w_dash
	.word w_READ
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_723A - *)
	.word w_PAD
	.word w_SWAP
	.word w_TYPE
	.word w_BRANCH
	.word .loword(t_721C - *)
t_723A:
	.word w_CLOSE
	.word w_q_DOSERROR
	.word w_EXIT
n_PREFIX:
	.byte $86,"PREFI",'X'|$80
	.word n_PRINT
w_PREFIX:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_C_at
	.word w_0BRANCH
	.word .loword(t_725F - *)
	.word w_HERE
	.word w_SET_PREFIX
	.word w_q_DOSERROR
	.word w_BRANCH
	.word .loword(t_726B - *)
t_725F:
	.word w_PAD
	.word w_GET_PREFIX
	.word w_q_DOSERROR
	.word w_PAD
	.word w_COUNT
	.word w_TYPE
t_726B:
	.word w_EXIT
n_BFILE:
	.byte $85,"BFIL",'E'|$80
	.word n_PREFIX
w_BFILE:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_C_at
	.word w_0BRANCH
	.word .loword(t_72C1 - *)
	.word w_HERE
	.word w_GET_FILE_INFO
	.word w_q_DOSERROR
	.word w_2DROP
	.word w_2DROP
	.word w_2DROP
	.word w_2DROP
	.word w_DROP
	.word w_FLUSH
	.word w_BLOCK_FILE
	.word w_at
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_72A7 - *)
	.word w_CLOSE
	.word w_q_DOSERROR
	.word w_0
	.word w_BLOCK_FILE
	.word w_store
t_72A7:
	.word w_HERE
	.word w_BLOCK_FILE_NAME
	.word w_OVER
	.word w_C_at
	.word w_1_plus
	.word w_CMOVE
	.word w_HERE
	.word w_BOPEN
	.word w_q_DOSERROR
	.word w_BLOCK_FILE
	.word w_store
	.word w_BRANCH
	.word .loword(t_72C7 - *)
t_72C1:
	.word w_BLOCK_FILE_NAME
	.word w_COUNT
	.word w_TYPE
t_72C7:
	.word w_EXIT
n_RENAME__2:
	.byte $86,"RENAM",'E'|$80
	.word n_BFILE
w_RENAME__2:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_PAD
	.word w_OVER
	.word w_C_at
	.word w_1_plus
	.word w_CMOVE
	.word w_BL
	.word w_WORD
	.word w_PAD
	.word w_SWAP
	.word w_RENAME
	.word w_q_DOSERROR
	.word w_EXIT
n_LOCK:
	.byte $84,"LOC",'K'|$80
	.word n_RENAME__2
w_LOCK:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_DUP
	.word w_GET_FILE_INFO
	.word w_q_DOSERROR
	.word w_2DROP
	.word w_2DROP
	.word w_2DROP
	.word w_2SWAP
	.word w_CLIT
	.byte $3D
	.word w_AND
	.word w_2SWAP
	.word w_SET_FILE_INFO
	.word w_q_DOSERROR
	.word w_EXIT
n_UNLOCK:
	.byte $86,"UNLOC",'K'|$80
	.word n_LOCK
w_UNLOCK:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_DUP
	.word w_GET_FILE_INFO
	.word w_q_DOSERROR
	.word w_2DROP
	.word w_2DROP
	.word w_2DROP
	.word w_2SWAP
	.word w_CLIT
	.byte $C2
	.word w_OR
	.word w_2SWAP
	.word w_SET_FILE_INFO
	.word w_q_DOSERROR
	.word w_EXIT
n_MAXBUFFERS:
	.byte $8A,"MAXBUFFER",'S'|$80
	.word n_UNLOCK
w_MAXBUFFERS:
	.word DOCOL
	.word w_SAVE_BUFFERS
	.word w_LIT
	.word $0404
	.word w_star
	.word w_LIMIT
	.word w_at
	.word w_SWAP
	.word w_dash
	.word w_DUP
	.word w_FIRST
	.word w_store
	.word w_DUP
	.word w_PREV
	.word w_store
	.word w_USE
	.word w_store
	.word w_EMPTY_BUFFERS
	.word w_EXIT
n_DELETE:
	.byte $86,"DELET",'E'|$80
	.word n_MAXBUFFERS
w_DELETE:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_DESTROY
	.word w_q_DOSERROR
	.word w_EXIT
n_MAXFILES:
	.byte $88,"MAXFILE",'S'|$80
	.word n_DELETE
w_MAXFILES:
	.word DOCOL
	.word w_SAVE_BUFFERS
	.word w_LIMIT
	.word w_at
	.word w_UAREA
	.word w_at
	.word w_ROT
	.word w_LIT
	.word $0400
	.word w_star
	.word w_dash
	.word w_DUP
	.word w_LIMIT
	.word w_store
	.word w_SWAP
	.word w_dash
	.word w_DUP
	.word w_FIRST
	.word w_plus_store
	.word w_DUP
	.word w_PREV
	.word w_plus_store
	.word w_USE
	.word w_plus_store
	.word w_EMPTY_BUFFERS
	.word w_EXIT
n_MAKE_BFILE:
	.byte $8A,"MAKE-BFIL",'E'|$80
	.word n_MAXFILES
w_MAKE_BFILE:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_CLIT
	.byte $C3
	.word w_4
	.word w_LIT
	.word $0400
	.word w_1
	.word w_CREATE__2
	.word w_q_DOSERROR
	.word w_EXIT
n_SAVE_AS:
	.byte $87,"SAVE-A",'S'|$80
	.word n_MAKE_BFILE
w_SAVE_AS:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_SAVE_FILE
	.word w_OVER
	.word w_C_at
	.word w_1_plus
	.word w_CMOVE
	.word w_SAVE_SYSTEM
	.word w_EXIT
n_TASK:
	.byte $84,"TAS",'K'|$80
	.word n_SAVE_AS
w_TASK:
	.word DOCOL
	.word w_EXIT
n_NOTERM:
	.byte $88,"-NOTERM",'-'|$80
	.word n_TASK
w_NOTERM:
	.word DOCOL
	.word w_EXIT
n_UCSTR:
	.byte $85,"UCST",'R'|$80
	.word n_NOTERM
w_UCSTR:
	.word DOCOL
	.word w_COUNT
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_7458 - *)
	.word w_0
	.word w_paren_DO_end
t_743B:
	.word w_DUP
	.word w_C_at
	.word w_DUP
	.word w_CLIT
	.byte $5F
	.word w_gt
	.word w_0BRANCH
	.word .loword(t_744E - *)
	.word w_BL
	.word w_dash
t_744E:
	.word w_OVER
	.word w_C_store
	.word w_1_plus
	.word w_paren_LOOP_end
	.word .loword(t_743B - *)
t_7458:
	.word w_DROP
	.word w_EXIT
n_UCWORD:
	.byte $86,"UCWOR",'D'|$80
	.word n_UCSTR
w_UCWORD:
	.word DOCOL
	.word w_DUP
	.word w_paren_WORD_end
	.word w_SWAP
	.word w_BL
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_7479 - *)
	.word w_DUP
	.word w_UCSTR
t_7479:
	.word w_EXIT
n_HIBYTE:
	.byte $86,"HIBYT",'E'|$80
	.word n_UCWORD
w_HIBYTE:
	.word L7486
L7486:
	lda $01,x
	sta $00,x
	sty $01,x
	jmp L089B

n_LOBYTE:
	.byte $86,"LOBYT",'E'|$80
	.word n_HIBYTE
w_LOBYTE:
	.word L749A
L749A:
	sty $01,x
	jmp L089B

n_HILOBYTES:
	.byte $89,"HILOBYTE",'S'|$80
	.word n_LOBYTE
w_HILOBYTES:
	.word DOCOL
	.word w_DUP
	.word w_HIBYTE
	.word w_SWAP
	.word w_LOBYTE
	.word w_EXIT
n_colon_MACRO:
	.byte $86,":MACR",'O'|$80
	.word n_HILOBYTES
w_colon_MACRO:
	.word DOCOL
	.word w_colon
	.word w_ASSEMBLER
	.word w_EXIT
n_bslash:
	.byte $C1,'\'|$80
	.word n_colon_MACRO
w_bslash:
	.word DOCOL
	.word w_0
	.word w_WORD
	.word w_DROP
	.word w_EXIT
n_ASCII:
	.byte $C5,"ASCI",'I'|$80
	.word n_bslash
w_ASCII:
	.word DOCOL
	.word w_BL
	.word w_WORD
	.word w_1_plus
	.word w_C_at
	.word w_LITERAL
	.word w_EXIT
n_CTRL:
	.byte $84,"CTR",'L'|$80
	.word n_ASCII
w_CTRL:
	.word DOCOL
	.word w_CLIT
	.byte $3F
	.word w_AND
	.word w_EXIT
n_MSLOT:
	.byte $85,"MSLO",'T'|$80
	.word n_CTRL
w_MSLOT:
	.word DOCON
	.word $0004
n_MODEM_IO:
	.byte $88,"MODEM-I",'O'|$80
	.word n_MSLOT
w_MODEM_IO:
	.word DOCOL
	.word w_LIT
	.word $CE00
	.word w_plus
	.word w_EXIT
n_MENABLE:
	.byte $87,"MENABL",'E'|$80
	.word n_MODEM_IO
w_MENABLE:
	.word DOCON
	.word $C400
n_MSTATUS:
	.byte $87,"MSTATU",'S'|$80
	.word n_MENABLE
w_MSTATUS:
	.word DOCON
	.word $CE01
n_MDATA:
	.byte $85,"MDAT",'A'|$80
	.word n_MSTATUS
w_MDATA:
	.word DOCON
	.word $CE00
n_MCOMMAND:
	.byte $88,"MCOMMAN",'D'|$80
	.word n_MDATA
w_MCOMMAND:
	.word DOCON
	.word $CE03
n_MMODE:
	.byte $85,"MMOD",'E'|$80
	.word n_MCOMMAND
w_MMODE:
	.word DOCON
	.word $CE02
n_MINTENABLE:
	.byte $8A,"MINTENABL",'E'|$80
	.word n_MMODE
w_MINTENABLE:
	.word DOCON
	.word $CE41
n_MINTDISABLE:
	.byte $8B,"MINTDISABL",'E'|$80
	.word n_MINTENABLE
w_MINTDISABLE:
	.word DOCON
	.word $CE40
n_MBUFF:
	.byte $85,"MBUF",'F'|$80
	.word n_MINTDISABLE
w_MBUFF:
	.word DOCON
	.word $2800
n_MBUFF_BOTTOM:
	.byte $8C,"MBUFF-BOTTO",'M'|$80
	.word n_MBUFF
w_MBUFF_BOTTOM:
	.word DOCON
	.word $4000
n_MBUFF_IN:
	.byte $88,"MBUFF-I",'N'|$80
	.word n_MBUFF_BOTTOM
w_MBUFF_IN:
	.word DOVAR
L75AF:
	.byte $8F                      ; .
L75B0:
	.byte $2E                      ; .
n_MBUFF_OUT:
	.byte $89,"MBUFF-OU",'T'|$80
	.word n_MBUFF_IN
w_MBUFF_OUT:
	.word DOVAR
L75BF:
	.byte $8E                      ; .
L75C0:
	.byte $2E                      ; .
n_MDATA_MASK:
	.byte $8A,"MDATA-MAS",'K'|$80
	.word n_MBUFF_OUT
w_MDATA_MASK:
	.word DOVAR
	.byte $7F,$00                  ; ..
n_INTERRUPT:
	.byte $89,"INTERRUP",'T'|$80
	.word n_MDATA_MASK
w_INTERRUPT:
	.word DOVAR
	.byte $D8,$AD,$FF,$CF,$AD,$00,$C4,$AD ; X-.O-.D-
	.byte $01,$CE,$29,$02,$D0,$09,$AD,$FF ; .N).P.-.
	.byte $CF,$AD,$00,$C3,$A5,$45,$40,$AD ; O-.C%E@-
	.byte $30,$C0,$AD,$AF,$75,$8D,$0D,$76 ; 0@-/u..v
	.byte $AD,$B0,$75,$8D,$0E,$76,$AD,$00 ; -0u..v-.
	.byte $CE,$2D,$D0,$75,$8D,$8E,$2E,$EE ; N-Pu...n
	.byte $AF,$75,$D0,$0F,$EE,$B0,$75,$AD ; /uP.n0u-
	.byte $B0,$75,$C9,$40,$D0,$05,$A9,$28 ; 0uI@P.)(
	.byte $8D,$B0,$75,$AD,$FF,$CF,$AD,$00 ; .0u-.O-.
	.byte $C3,$A5,$45,$40          ; C%E@
n_MODE_CODE:
	.byte $89,"MODE-COD",'E'|$80
	.word n_INTERRUPT
w_MODE_CODE:
	.word DOVAR
L763A:
	.byte $4E,$00                  ; N.
n_COMMAND_CODE:
	.byte $8C,"COMMAND-COD",'E'|$80
	.word n_MODE_CODE
w_COMMAND_CODE:
	.word DOVAR
L764D:
	.byte $36,$00                  ; 6.
n_TRANSMITTING_CODE:
	.byte $91,"TRANSMITTING-COD",'E'|$80
	.word n_COMMAND_CODE
w_TRANSMITTING_CODE:
	.word DOVAR
L7665:
	.byte $37,$00                  ; 7.
n_BAUD_CODE:
	.byte $89,"BAUD-COD",'E'|$80
	.word n_TRANSMITTING_CODE
w_BAUD_CODE:
	.word DOVAR
L7675:
	.byte $3B,$00                  ; ;.
n_300_BAUD:
	.byte $88,"300-BAU",'D'|$80
	.word n_BAUD_CODE
w_300_BAUD:
	.word DOCOL
	.word w_CLIT
	.byte $36
	.word w_BAUD_CODE
	.word w_C_store
	.word w_EXIT
n_1200_BAUD:
	.byte $89,"1200-BAU",'D'|$80
	.word n_300_BAUD
w_1200_BAUD:
	.word DOCOL
	.word w_CLIT
	.byte $38
	.word w_BAUD_CODE
	.word w_C_store
	.word w_EXIT
n_2400_BAUD:
	.byte $89,"2400-BAU",'D'|$80
	.word n_1200_BAUD
w_2400_BAUD:
	.word DOCOL
	.word w_CLIT
	.byte $3B
	.word w_BAUD_CODE
	.word w_C_store
	.word w_EXIT
n_4800_BAUD:
	.byte $89,"4800-BAU",'D'|$80
	.word n_2400_BAUD
w_4800_BAUD:
	.word DOCOL
	.word w_CLIT
	.byte $3C
	.word w_BAUD_CODE
	.word w_C_store
	.word w_EXIT
n_9600_BAUD:
	.byte $89,"9600-BAU",'D'|$80
	.word n_4800_BAUD
w_9600_BAUD:
	.word DOCOL
	.word w_CLIT
	.byte $3D
	.word w_BAUD_CODE
	.word w_C_store
	.word w_EXIT
n_19200_BAUD:
	.byte $8A,"19200-BAU",'D'|$80
	.word n_9600_BAUD
w_19200_BAUD:
	.word DOCOL
	.word w_CLIT
	.byte $3E
	.word w_BAUD_CODE
	.word w_C_store
	.word w_EXIT
n_38400_BAUD:
	.byte $8A,"38400-BAU",'D'|$80
	.word n_19200_BAUD
w_38400_BAUD:
	.word DOCOL
	.word w_CLIT
	.byte $3F
	.word w_BAUD_CODE
	.word w_C_store
	.word w_EXIT
n_INIT_ACIA:
	.byte $89,"INIT-ACI",'A'|$80
	.word n_38400_BAUD
w_INIT_ACIA:
	.word L7727
L7727:
	lda $CFFF
	lda $C400
	lda L763A
	sta $CE02
	lda L7675
	sta $CE02
	lda L764D
	sta $CE03
	sta $CE41
	cli
	jmp L089B

n_NO_INT:
	.byte $86,"NO-IN",'T'|$80
	.word n_INIT_ACIA
w_NO_INT:
	.word L7751
L7751:
	lda $CFFF
	lda $C400
	sta $CE40
	sei
	jmp L089B

n_INIT_MODEM:
	.byte $8A,"INIT-MODE",'M'|$80
	.word n_NO_INT
w_INIT_MODEM:
	.word DOCOL
	.word w_INTERRUPT
	.word w_LIT
	.word $03FE
	.word w_store
	.word w_INIT_ACIA
	.word w_EXIT
n_q_gt_MODEM:
	.byte $87,"?>MODE",'M'|$80
	.word n_INIT_MODEM
w_q_gt_MODEM:
	.word L7785
L7785:
	lda $CFFF
	lda $C400
	sei
	lda L7665
	sta $CE03
	lda $CE01
	and #$01
	beq L779A
	dey
L779A:
	lda L764D
	sta $CE03
	cli
	tya
	pha
	jmp L0894

n_gt_MODEM:
	.byte $86,">MODE",'M'|$80
	.word n_q_gt_MODEM
w_gt_MODEM:
	.word L77B1
L77B1:
	lda $CFFF
	lda $C400
	sei
	lda L7665
	sta $CE03
	lda $00,x
	sta $CE00
L77C3:
	lda $CE01
	and #$01
	beq L77C3
	lda L764D
	sta $CE03
	cli
	jmp L09B2

n_MBUFF_gt:
	.byte $86,"MBUFF",'>'|$80
	.word n_gt_MODEM
w_MBUFF_gt:
	.word L77DF
L77DF:
	lda L75AF
	cmp L75BF
	bne L77F3
	lda L75B0
	cmp L75C0
	bne L77F3
	tya
	jmp L0C1C

L77F3:
	dex
	dex
	lda L75BF
	sta L7802
	lda L75C0
	sta L7803
L7802 = * + 1
L7803 = * + 2
	lda $2E8D
	sta $00,x
	sty $01,x
	inc L75BF
	bne L781C
	inc L75C0
	lda L75C0
	cmp #$40
	bne L781C
	lda #$28
	sta L75C0
L781C:
	lda #$FF
	pha
	jmp L0894

n_gt_CUR:
	.byte $84,">CU",'R'|$80
	.word n_MBUFF_gt
w_gt_CUR:
	.word L782B
L782B:
	clc
	lda $28
	adc $24
	pha
	lda $29
	adc #$00
	jmp L0894

n_MIOFF:
	.byte $85,"MIOF",'F'|$80
	.word n_gt_CUR
w_MIOFF:
	.word DOCOL
	.word w_LIT
	.word $40EB
	.word w_CFA
	.word w_lt_KEY_gt
	.word w_store
	.word w_LIT
	.word $4104
	.word w_CFA
	.word w_lt_ESCKEY_gt
	.word w_store
	.word w_EXIT
n_lt_TERM_gt:
	.byte $86,"<TERM",'>'|$80
	.word n_MIOFF
w_lt_TERM_gt:
	.word DOVAR
	.byte $2A,$90                  ; *.
n_MINPUT:
	.byte $86,"MINPU",'T'|$80
	.word n_lt_TERM_gt
w_MINPUT:
	.word DOVAR
	.byte $FF,$FF                  ; ..
n_TOGGLE_MINPUT:
	.byte $8D,"TOGGLE-MINPU",'T'|$80
	.word n_MINPUT
w_TOGGLE_MINPUT:
	.word DOCOL
	.word w_MINPUT
	.word w_at
	.word w_0_eq
	.word w_MINPUT
	.word w_store
	.word w_EXIT
n_KEY_gt:
	.byte $84,"KEY",'>'|$80
	.word n_TOGGLE_MINPUT
w_KEY_gt:
	.word DOCOL
	.word w_q_KEY
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_78A5 - *)
	.word w_paren_KEY_end
	.word w_SWAP
t_78A5:
	.word w_EXIT
n_DOCUR40:
	.byte $87,"DOCUR4",'0'|$80
	.word n_KEY_gt
w_DOCUR40:
	.word DOCOL
	.word w_gt_CUR
	.word w_C_at
	.word w_CLIT
	.byte $FF
	.word w_gt_CUR
	.word w_C_store
	.word w_CLIT
	.byte $C8
	.word w_0
	.word w_paren_DO_end
t_78C5:
	.word w_paren_LOOP_end
	.word .loword(t_78C5 - *)
	.word w_gt_CUR
	.word w_C_store
	.word w_EXIT
n_UNDERCUR40:
	.byte $8A,"UNDERCUR4",'0'|$80
	.word n_DOCUR40
w_UNDERCUR40:
	.word DOCOL
	.word w_gt_CUR
	.word w_C_at
	.word w_CLIT
	.byte $7F
	.word w_AND
	.word w_EXIT
n_lt_UNDERCUR_gt:
	.byte $8A,"<UNDERCUR",'>'|$80
	.word n_UNDERCUR40
w_lt_UNDERCUR_gt:
	.word DOVAR
	.byte $3F,$92                  ; ?.
n_lt_DOCUR_gt:
	.byte $87,"<DOCUR",'>'|$80
	.word n_lt_UNDERCUR_gt
w_lt_DOCUR_gt:
	.word DOVAR
	.byte $AD,$84                  ; -.
n_lt_KBD_gt_gt:
	.byte $86,"<KBD>",'>'|$80
	.word n_lt_DOCUR_gt
w_lt_KBD_gt_gt:
	.word DOVAR
	.byte $21,$92                  ; !.
n_MIKEY_gt:
	.byte $86,"MIKEY",'>'|$80
	.word n_lt_KBD_gt_gt
w_MIKEY_gt:
	.word DOCOL
	.word w_lt_KBD_gt_gt
	.word w_at
	.word w_EXECUTE
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_7941 - *)
	.word w_OVER
	.word w_CLIT
	.byte $1D
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_793D - *)
	.word w_TOGGLE_MINPUT
	.word w_2DROP
	.word w_0
t_793D:
	.word w_BRANCH
	.word .loword(t_797B - *)
t_7941:
	.word w_MINPUT
	.word w_at
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_797B - *)
	.word w_DROP
	.word w_MBUFF_gt
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_797B - *)
	.word w_OVER
	.word w_CLIT
	.byte $0A
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_7968 - *)
	.word w_2DROP
	.word w_0
	.word w_BRANCH
	.word .loword(t_797B - *)
t_7968:
	.word w_OVER
	.word w_CLIT
	.byte $07
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_797B - *)
	.word w_2DROP
	.word w_0
	.word w_BL
	.word w_gt_MODEM
t_797B:
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_7998 - *)
	.word w_OVER
	.word w_CLIT
	.byte $1F
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_7998 - *)
	.word w_DROP
	.word w_DROP
	.word w_lt_TERM_gt
	.word w_at
	.word w_EXECUTE
	.word w_0
t_7998:
	.word w_EXIT
n_MIKEY:
	.byte $85,"MIKE",'Y'|$80
	.word n_MIKEY_gt
w_MIKEY:
	.word DOCOL
t_79A4:
	.word w_MIKEY_gt
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_79B6 - *)
	.word w_lt_DOCUR_gt
	.word w_at
	.word w_EXECUTE
	.word w_BRANCH
	.word .loword(t_79A4 - *)
t_79B6:
	.word w_DUP
	.word w_BL
	.word w_eq
	.word w_1
	.word w_BUTTON
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_79CE - *)
	.word w_DROP
	.word w_lt_UNDERCUR_gt
	.word w_at
	.word w_EXECUTE
t_79CE:
	.word w_EXIT
n_MION:
	.byte $84,"MIO",'N'|$80
	.word n_MIKEY
w_MION:
	.word DOCOL
	.word w_LIT
	.word $79A4
	.word w_CFA
	.word w_DUP
	.word w_lt_KEY_gt
	.word w_store
	.word w_lt_ESCKEY_gt
	.word w_store
	.word w_EXIT
n_T:
	.byte $81,'T'|$80
	.word n_MION
w_T:
	.word DOCOL
	.word w_MION
t_79F3:
	.word w_lt_KBD_gt_gt
	.word w_at
	.word w_EXECUTE
	.word w_0BRANCH
	.word .loword(t_7A0E - *)
	.word w_DUP
	.word w_CLIT
	.byte $1C
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_7A0C - *)
	.word w_DROP
	.word w_QUIT
t_7A0C:
	.word w_gt_MODEM
t_7A0E:
	.word w_MBUFF_gt
	.word w_0BRANCH
	.word .loword(t_7A42 - *)
	.word w_CLIT
	.byte $0A
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_7A25 - *)
	.word w_DROP
	.word w_BRANCH
	.word .loword(t_7A3E - *)
t_7A25:
	.word w_CLIT
	.byte $1C
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_7A38 - *)
	.word w_DROP
	.word w_QUIT
	.word w_BRANCH
	.word .loword(t_7A3E - *)
t_7A38:
	.word w_DUP
	.word w_EMIT
	.word w_DROP
t_7A3E:
	.word w_BRANCH
	.word .loword(t_7A48 - *)
t_7A42:
	.word w_lt_DOCUR_gt
	.word w_at
	.word w_EXECUTE
t_7A48:
	.word w_BRANCH
	.word .loword(t_79F3 - *)
	.word w_EXIT
n_TI:
	.byte $82,"T",'I'|$80
	.word n_T
w_TI:
	.word DOCOL
	.word w_INIT_MODEM
	.word w_T
	.word w_EXIT
n_MODEM_WARM:
	.byte $8A,"MODEM-WAR",'M'|$80
	.word n_TI
w_MODEM_WARM:
	.word DOCOL
	.word w_INIT_MODEM
	.word w_paren_WARM_end
	.word w_EXIT
n_VIDEX:
	.byte $87,"-VIDEX",'-'|$80
	.word n_MODEM_WARM
w_VIDEX:
	.word DOCOL
	.word w_EXIT
n_ON:
	.byte $82,"O",'N'|$80
	.word n_VIDEX
w_ON:
	.word L7A85
L7A85:
	dey
	tya
	sta ($00,x)
	inc $00,x
	bne L7A8F
	inc $01,x
L7A8F:
	sta ($00,x)
	jmp L09B2

n_OFF:
	.byte $83,"OF",'F'|$80
	.word n_ON
w_OFF:
	.word L7A9C
L7A9C:
	tya
	sta ($00,x)
	inc $00,x
	bne L7AA5
	inc $01,x
L7AA5:
	sta ($00,x)
	jmp L09B2

n_VSLOT:
	.byte $85,"VSLO",'T'|$80
	.word n_OFF
w_VSLOT:
	.word DOCON
	.word $0003
n_SCR_WIDTH:
	.byte $89,"SCR-WIDT",'H'|$80
	.word n_VSLOT
w_SCR_WIDTH:
	.word DOCON
	.word $0050
n_SCR_HEIGHT:
	.byte $8A,"SCR-HEIGH",'T'|$80
	.word n_SCR_WIDTH
w_SCR_HEIGHT:
	.word DOCON
	.word $0018
n_SCREEN__2:
	.byte $86,"SCREE",'N'|$80
	.word n_SCR_HEIGHT
w_SCREEN__2:
	.word DOCON
	.word L2000
n_SCR_IO_MEM:
	.byte $8A,"SCR-IO-ME",'M'|$80
	.word n_SCREEN__2
w_SCR_IO_MEM:
	.word DOCON
	.word $CC00
n_num_SCREEN:
	.byte $87,"#SCREE","N",' '|$80
	.word n_SCR_IO_MEM
w_num_SCREEN:
	.word DOCON
	.word $0780
n_SCR_BUFF:
	.byte $88,"SCR-BUF",'F'|$80
	.word n_num_SCREEN
w_SCR_BUFF:
	.word L7B11
L7B11:
	clc
	lda #$00
	adc $00,x
	sta $00,x
	lda #$20
	adc $01,x
	sta $01,x
	jmp L089B

n_SCR_MEM:
	.byte $87,"SCR-ME",'M'|$80
	.word n_SCR_BUFF
w_SCR_MEM:
	.word L7B2D
L7B2D:
	clc
	lda #$00
	adc $00,x
	sta $00,x
	lda #$CC
	adc $01,x
	sta $01,x
	jmp L089B

n_SCR_LBASES:
	.byte $8A,"SCR-LBASE",'S'|$80
	.word n_SCR_MEM
w_SCR_LBASES:
	.word DOVAR
L7B4C:
	.byte $00,$50,$A0,$F0,$40,$90,$E0,$30 ; .P p@.`0
	.byte $80,$D0,$20,$70,$C0,$10,$60,$B0 ; .P p@.`0
	.byte $00,$50,$A0,$F0,$40,$90,$E0,$30 ; .P p@.`0
n_SCR_HBASES:
	.byte $8A,"SCR-HBASE",'S'|$80
	.word n_SCR_LBASES
w_SCR_HBASES:
	.word DOVAR
L7B73:
	.byte "    !!!"
	.byte $22,$22,$22              ; """
	.byte "###$$$%%%%&&&'"
n_VAR:
	.byte $83,"VA",'R'|$80
	.word n_SCR_HBASES
w_VAR:
	.word DOCOL
	.word w_VARIABLE
	.word w_LATEST
	.word w_gt_BODY
	.word w_store
	.word w_EXIT
n_VIO:
	.byte $83,"VI",'O'|$80
	.word n_VAR
w_VIO:
	.word DOCOL
	.word w_LIT
	.word $C080
	.word w_VSLOT
	.word w_CLIT
	.byte $10
	.word w_star
	.word w_plus
	.word w_plus
	.word w_EXIT
n_REG:
	.byte $83,"RE",'G'|$80
	.word n_VIO
w_REG:
	.word DOCON
	.word $C0B0
n_VAL:
	.byte $83,"VA",'L'|$80
	.word n_REG
w_VAL:
	.word DOCON
	.word $C0B1
n_CUR_X:
	.byte $85,"CUR-",'X'|$80
	.word n_VAL
w_CUR_X:
	.word DOVAR
L7BD4:
	.byte $0C,$00                  ; ..
n_CUR_Y:
	.byte $85,"CUR-",'Y'|$80
	.word n_CUR_X
w_CUR_Y:
	.word DOVAR
L7BE0:
	.byte $02,$00                  ; ..
n_INS:
	.byte $83,"IN",'S'|$80
	.word n_CUR_Y
w_INS:
	.word DOVAR
	.byte $00,$00                  ; ..
n_WRAPMODE:
	.byte $88,"WRAPMOD",'E'|$80
	.word n_INS
w_WRAPMODE:
	.word DOVAR
L7BF9:
	.byte $00,$00                  ; ..
n_INVMODE:
	.byte $87,"INVMOD",'E'|$80
	.word n_WRAPMODE
w_INVMODE:
	.word DOVAR
L7C07:
	.byte $00,$00                  ; ..
n_SCROLL_LAG:
	.byte $8A,"SCROLL-LA",'G'|$80
	.word n_INVMODE
w_SCROLL_LAG:
	.word DOVAR
L7C18:
	.byte $10,$00                  ; ..
n_UPDATE_TIMER:
	.byte $8C,"UPDATE-TIME",'R'|$80
	.word n_SCROLL_LAG
w_UPDATE_TIMER:
	.word DOVAR
L7C2B:
	.byte $00,$00                  ; ..
n_KEYGO:
	.byte $85,"KEYG",'O'|$80
	.word n_UPDATE_TIMER
w_KEYGO:
	.word DOVAR
L7C37:
	.byte $00                      ; .
L7C38:
	.byte $00                      ; .
n_GEEKO:
	.byte $85,"GEEK",'O'|$80
	.word n_KEYGO
w_GEEKO:
	.word DOVAR
	.byte $00,$08                  ; ..
n_BEEP_MAX:
	.byte $88,"BEEP-MA",'X'|$80
	.word n_GEEKO
w_BEEP_MAX:
	.word DOVAR
	.byte $E0,$00                  ; `.
n_BEEP_MIN:
	.byte $88,"BEEP-MI",'N'|$80
	.word n_BEEP_MAX
w_BEEP_MIN:
	.word DOVAR
	.byte $08,$00                  ; ..
n_BEEP_LEN:
	.byte $88,"BEEP-LE",'N'|$80
	.word n_BEEP_MIN
w_BEEP_LEN:
	.word DOVAR
	.byte $E0,$00                  ; `.
n_BEEP_DECAY:
	.byte $8A,"BEEP-DECA",'Y'|$80
	.word n_BEEP_LEN
w_BEEP_DECAY:
	.word DOVAR
	.byte $18,$00                  ; ..
n_BEEP_RELAX:
	.byte $8A,"BEEP-RELA",'X'|$80
	.word n_BEEP_DECAY
w_BEEP_RELAX:
	.word DOVAR
	.byte $01,$00                  ; ..
n_PP:
	.byte $82,"P",'P'|$80
	.word n_BEEP_RELAX
w_PP:
	.word DOVAR
	.byte $25,$8D                  ; %.
n_ENTER_INSERT:
	.byte $8C,"ENTER-INSER",'T'|$80
	.word n_PP
w_ENTER_INSERT:
	.word DOCOL
	.word w_INS
	.word w_ON
	.word w_EXIT
n_EXIT_INSERT:
	.byte $8B,"EXIT-INSER",'T'|$80
	.word n_ENTER_INSERT
w_EXIT_INSERT:
	.word DOCOL
	.word w_INS
	.word w_OFF
	.word w_EXIT
n_ENTER_STANDOUT:
	.byte $8E,"ENTER-STANDOU",'T'|$80
	.word n_EXIT_INSERT
w_ENTER_STANDOUT:
	.word DOCOL
	.word w_INVMODE
	.word w_ON
	.word w_EXIT
n_EXIT_STANDOUT:
	.byte $8D,"EXIT-STANDOU",'T'|$80
	.word n_ENTER_STANDOUT
w_EXIT_STANDOUT:
	.word DOCOL
	.word w_INVMODE
	.word w_OFF
	.word w_EXIT
n_VREG_comma:
	.byte $85,"VREG",','|$80
	.word n_EXIT_STANDOUT
w_VREG_comma:
	.word DOCOL
	.word w_num__2
	.word w_LDA_comma
	.word w_REG
	.word w_STA_comma
	.word w_EXIT
n_VREG_DEFAULTS:
	.byte $8D,"VREG-DEFAULT",'S'|$80
	.word n_VREG_comma
w_VREG_DEFAULTS:
	.word DOVAR
	.byte $7B,$50,$62,$29,$1B,$00,$18,$19 ; {Pb)....
	.byte $00,$08,$88,$08,$00,$00,$00,$00 ; ........
n_REGISTER:
	.byte $88,"REGISTE",'R'|$80
	.word n_VREG_DEFAULTS
w_REGISTER:
	.word L7D3E
L7D3E:
	lda $00,x
	sta $C0B0
	lda #$B1
	sta $00,x
	lda #$C0
	sta $01,x
	jmp L089B

n_SCR_BUFF_TO_MEM_comma:
	.byte $90,"SCR-BUFF-TO-MEM",','|$80
	.word n_REGISTER
w_SCR_BUFF_TO_MEM_comma:
	.word DOCOL
	.word w_4
	.word w_0
	.word w_paren_DO_end
t_7D69:
	.word w_I
	.word w_4
	.word w_star
	.word w_VIO
	.word w_LDA_comma
	.word w_BEGIN_comma
	.word w_2
	.word w_0
	.word w_paren_DO_end
t_7D7B:
	.word w_J
	.word w_2_star
	.word w_I
	.word w_plus
	.word w_LIT
	.word $0100
	.word w_star
	.word w_SCR_BUFF
	.word w_comma_Y
	.word w_LDA_comma
	.word w_I
	.word w_LIT
	.word $0100
	.word w_star
	.word w_SCR_MEM
	.word w_comma_Y
	.word w_STA_comma
	.word w_paren_LOOP_end
	.word .loword(t_7D7B - *)
	.word w_INY_comma
	.word w_0_eq__2
	.word w_UNTIL_comma
	.word w_paren_LOOP_end
	.word .loword(t_7D69 - *)
	.word w_EXIT
n_UPDATE_VIDEX:
	.byte $8C,"UPDATE-VIDE",'X'|$80
	.word n_SCR_BUFF_TO_MEM_comma
w_UPDATE_VIDEX:
	.word L7DBE
L7DBE:
	lda $CFFF
	lda $C300
	lda $C0B0
L7DC7:
	lda L2000,y
	sta $CC00,y
	lda L2100,y
	sta $CD00,y
	iny
	bne L7DC7
	lda $C0B4
L7DD9:
	lda L2200,y
	sta $CC00,y
	lda L2300,y
	sta $CD00,y
	iny
	bne L7DD9
	lda $C0B8
L7DEB:
	lda L2400,y
	sta $CC00,y
	lda L2500,y
	sta $CD00,y
	iny
	bne L7DEB
	lda $C0BC
L7DFD:
	lda L2600,y
	sta $CC00,y
	lda L2700,y
	sta $CD00,y
	iny
	bne L7DFD
	jmp L089B

n_0_lt_gt_q_EXIT:
	.byte $8A,"--0<>?EXI",'T'|$80
	.word n_UPDATE_VIDEX
w_0_lt_gt_q_EXIT:
	.word L7E1E
L7E1E:
	lda $00,x
	sta $03
	lda $01,x
	sta $04
	lda ($03),y
	sta $05
	iny
	lda ($03),y
	sta $06
	dey
	ora $05
	beq L7E4C
	sec
	lda $05
	sbc #$01
	sta ($03),y
	sta $07
	lda $06
	sbc #$00
	iny
	sta ($03),y
	dey
	ora $07
	bne L7E4C
	jmp L09B2

L7E4C:
	pla
	sta IP
	pla
	sta $0C
	jmp L09B2

n_q_UPDATE_VIDEX:
	.byte $8D,"?UPDATE-VIDE",'X'|$80
	.word n_0_lt_gt_q_EXIT
w_q_UPDATE_VIDEX:
	.word DOCOL
	.word w_UPDATE_TIMER
	.word w_0_lt_gt_q_EXIT
	.word w_UPDATE_VIDEX
	.word w_EXIT
n_q_UPDATE_VIDEX_store:
	.byte $8E,"?UPDATE-VIDEX",'!'|$80
	.word n_q_UPDATE_VIDEX
w_q_UPDATE_VIDEX_store:
	.word DOCOL
	.word w_UPDATE_TIMER
	.word w_at
	.word w_0BRANCH
	.word .loword(t_7E90 - *)
	.word w_UPDATE_VIDEX
	.word w_UPDATE_TIMER
	.word w_OFF
t_7E90:
	.word w_EXIT
n_SCR_MEM_ADDR:
	.byte $8C,"SCR-MEM-ADD",'R'|$80
	.word n_q_UPDATE_VIDEX_store
w_SCR_MEM_ADDR:
	.word L7EA3
L7EA3:
	lda $CFFF
	lda $C300
	lda $01,x
	and #$06
	asl a
	tay
	lda $C0B0,y
	lda $01,x
	and #$01
	clc
	adc #$CC
	sta $01,x
	jmp L089B

n_VAL_plus_store_comma:
	.byte $86,"VAL+!",','|$80
	.word n_SCR_MEM_ADDR
w_VAL_plus_store_comma:
	.word DOCOL
	.word w_MODE
	.word w_at
	.word w_CLIT
	.byte $0F
	.word w_VREG_comma
	.word w_VAL
	.word w_LDA_comma
	.word w_CLC_comma
	.word w_MODE
	.word w_store
	.word w_ADC_comma
	.word w_VAL
	.word w_STA_comma
	.word w_CS
	.word w_IF_comma
	.word w_CLIT
	.byte $0E
	.word w_VREG_comma
	.word w_VAL
	.word w_INC_comma
	.word w_THEN_comma
	.word w_EXIT
n_VAL_store_comma:
	.byte $86,"VAL-!",','|$80
	.word n_VAL_plus_store_comma
w_VAL_store_comma:
	.word DOCOL
	.word w_MODE
	.word w_at
	.word w_CLIT
	.byte $0F
	.word w_VREG_comma
	.word w_VAL
	.word w_LDA_comma
	.word w_SEC_comma
	.word w_MODE
	.word w_store
	.word w_SBC_comma
	.word w_VAL
	.word w_STA_comma
	.word w_CS
	.word w_NOT
	.word w_IF_comma
	.word w_CLIT
	.byte $0E
	.word w_VREG_comma
	.word w_VAL
	.word w_DEC_comma
	.word w_THEN_comma
	.word w_EXIT
n_ILINE__2:
	.byte $85,"ILIN",'E'|$80
	.word n_VAL_store_comma
w_ILINE__2:
	.word L7F34
L7F34:
	stx $12
	lda $00,x
	sta $07
	ldx #$17
L7F3C:
	lda L7B4C,x
	sta $03
	lda L7B73,x
	sta $04
	cpx $07
	beq L7F63
	dex
	lda L7B4C,x
	sta $05
	lda L7B73,x
	sta $06
L7F55:
	lda ($05),y
	sta ($03),y
	iny
	cpy #$50
	bne L7F55
	ldy #$00
	jmp L7F3C

L7F63:
	lda #$20
L7F65:
	sta ($03),y
	iny
	cpy #$50
	bne L7F65
	lda L7C18
	sta L7C2B
	ldx $12
	jmp L09B2

n_DLINE__2:
	.byte $85,"DLIN",'E'|$80
	.word n_ILINE__2
w_DLINE__2:
	.word L7F81
L7F81:
	stx $12
	lda $00,x
	sta $07
	tax
L7F88:
	lda L7B4C,x
	sta $03
	lda L7B73,x
	sta $04
	cpx #$17
	beq L7FAF
	inx
	lda L7B4C,x
	sta $05
	lda L7B73,x
	sta $06
L7FA1:
	lda ($05),y
	sta ($03),y
	iny
	cpy #$50
	bne L7FA1
	ldy #$00
	jmp L7F88

L7FAF:
	lda #$20
L7FB1:
	sta ($03),y
	iny
	cpy #$50
	bne L7FB1
	lda L7C18
	sta L7C2B
	ldx $12
	jmp L09B2

n_INSERT_LINE:
	.byte $8B,"INSERT-LIN",'E'|$80
	.word n_DLINE__2
w_INSERT_LINE:
	.word DOCOL
	.word w_CUR_Y
	.word w_at
	.word w_ILINE__2
	.word w_EXIT
n_DELETE_LINE:
	.byte $8B,"DELETE-LIN",'E'|$80
	.word n_INSERT_LINE
w_DELETE_LINE:
	.word DOCOL
	.word w_CUR_Y
	.word w_at
	.word w_DLINE__2
	.word w_EXIT
n_TOP__2:
	.byte $83,"TO",'P'|$80
	.word n_DELETE_LINE
w_TOP__2:
	.word L7FFB
L7FFB:
	lda #$0E
	sta $C0B0
	sty $C0B1
	lda #$0F
	sta $C0B0
	sty $C0B1
	sty L7BD4
	sty L7BE0
	jmp L089B

n_LEFT__2:
	.byte $84,"LEF",'T'|$80
	.word n_TOP__2
w_LEFT__2:
	.word L801D
L801D:
	lda L7BD4
	bne L8054
	lda L7BF9
	bne L802A
	jmp L089B

L802A:
	lda #$4F
	sta L7BD4
	lda #$17
	cmp L7BE0
	bne L8051
	lda #$0F
	sta $C0B0
	lda $C0B1
	clc
	adc #$4F
	sta $C0B1
	bcc L804E
	lda #$0E
	sta $C0B0
	inc $C0B1
L804E:
	jmp L089B

L8051:
	dec L7BE0
L8054:
	lda #$0F
	sta $C0B0
	lda $C0B1
	sec
	sbc #$01
	sta $C0B1
	bcs L806C
	lda #$0E
	sta $C0B0
	dec $C0B1
L806C:
	dec L7BD4
	jmp L089B

n_RIGHT__2:
	.byte $85,"RIGH",'T'|$80
	.word n_LEFT__2
w_RIGHT__2:
	.word L807C
L807C:
	lda #$4F
	cmp L7BD4
	bne L80BC
	lda L7BF9
	bne L808B
	jmp L089B

L808B:
	sty L7BD4
	lda L7BE0
	cmp #$17
	bne L80B6
	lda #$0F
	sta $C0B0
	lda $C0B1
	sec
	sbc #$4F
	sta $C0B1
	bcs L80AD
	lda #$0E
	sta $C0B0
	dec $C0B1
L80AD:
	dex
	dex
	sty $00,x
	sty $01,x
	jmp L7F81

L80B6:
	inc L7BE0
	jmp L80BF

L80BC:
	inc L7BD4
L80BF:
	lda #$0F
	sta $C0B0
	lda $C0B1
	clc
	adc #$01
	sta $C0B1
	bcc L80D7
	lda #$0E
	sta $C0B0
	inc $C0B1
L80D7:
	jmp L089B

n_paren_BEEP_end:
	.byte $86,"(BEEP",')'|$80
	.word n_RIGHT__2
w_paren_BEEP_end:
	.word L80E5
L80E5:
	lda $00,x
	stx $12
	tax
L80EA:
	bit $C030
	txa
	tay
L80EF:
	dey
	bne L80EF
	dex
	bne L80EA
	ldx $12
	jmp L09B2

n_BEEP:
	.byte $84,"BEE",'P'|$80
	.word n_paren_BEEP_end
w_BEEP:
	.word DOCOL
	.word w_BEEP_LEN
	.word w_at
	.word w_DUP
	.word w_paren_BEEP_end
	.word w_BEEP_DECAY
	.word w_at
	.word w_dash
	.word w_BEEP_MIN
	.word w_at
	.word w_MAX
	.word w_BEEP_LEN
	.word w_store
	.word w_EXIT
n_PISS:
	.byte $84,"PIS",'S'|$80
	.word n_BEEP
w_PISS:
	.word DOCOL
	.word w_PP
	.word w_at
	.word w_q_DUP
	.word w_0BRANCH
	.word .loword(t_8132 - *)
	.word w_EXECUTE
t_8132:
	.word w_EXIT
n_RELAX:
	.byte $85,"RELA",'X'|$80
	.word n_PISS
w_RELAX:
	.word DOCOL
	.word w_KEYGO
	.word w_at
	.word w_GEEKO
	.word w_at
	.word w_U_lt
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_8154 - *)
	.word w_KEYGO
	.word w_OFF
	.word w_PISS
t_8154:
	.word w_BEEP_LEN
	.word w_at
	.word w_BEEP_RELAX
	.word w_at
	.word w_plus
	.word w_BEEP_MAX
	.word w_at
	.word w_MIN
	.word w_BEEP_LEN
	.word w_store
	.word w_EXIT
n_RETURN__2:
	.byte $86,"RETUR",'N'|$80
	.word n_RELAX
w_RETURN__2:
	.word L8175
L8175:
	lda #$0F
	sta $C0B0
	lda $C0B1
	sec
	sbc L7BD4
	sta $C0B1
	bcs L818E
	lda #$0E
	sta $C0B0
	dec $C0B1
L818E:
	sty L7BD4
	jmp L089B

n_UP__3:
	.byte $82,"U",'P'|$80
	.word n_RETURN__2
w_UP__3:
	.word L819B
L819B:
	lda L7BE0
	beq L81BB
	lda #$0F
	sta $C0B0
	lda $C0B1
	sec
	sbc #$50
	sta $C0B1
	bcs L81B8
	lda #$0E
	sta $C0B0
	dec $C0B1
L81B8:
	dec L7BE0
L81BB:
	jmp L089B

n_DOWN__2:
	.byte $84,"DOW",'N'|$80
	.word n_UP__3
w_DOWN__2:
	.word L81C7
L81C7:
	lda L7BE0
	cmp #$17
	bne L81D7
	dex
	dex
	sty $00,x
	sty $01,x
	jmp L7F81

L81D7:
	lda #$0F
	sta $C0B0
	lda $C0B1
	clc
	adc #$50
	sta $C0B1
	bcc L81EF
	lda #$0E
	sta $C0B0
	inc $C0B1
L81EF:
	inc L7BE0
	jmp L089B

n_TAB:
	.byte $83,"TA",'B'|$80
	.word n_DOWN__2
w_TAB:
	.word L81FD
L81FD:
	lda L7BD4
	sta $03
	and #$F8
	clc
	adc #$08
	cmp #$50
	bcc L823B
	lda L7BF9
	beq L8235
	lda #$0F
	sta $C0B0
	lda $C0B1
	sec
	sbc L7BD4
	sta $C0B1
	bcs L8229
	lda #$0E
	sta $C0B0
	dec $C0B1
L8229:
	dex
	dex
	sty $00,x
	sty $01,x
	sty L7BD4
	jmp L81C7

L8235:
	jmp L089B

	.byte $4C,$5B,$82              ; L[.
L823B:
	sta L7BD4
	sec
	sbc $03
	sta $03
	lda #$0F
	sta $C0B0
	lda $C0B1
	clc
	adc $03
	sta $C0B1
	bcc L825B
	lda #$0E
	sta $C0B0
	inc $C0B1
L825B:
	jmp L089B

n_CLEOL:
	.byte $85,"CLEO",'L'|$80
	.word n_TAB
w_CLEOL:
	.word L8268
L8268:
	ldy L7BE0
	lda L7B4C,y
	sta $03
	lda L7B73,y
	sta $04
	ldy L7BD4
	lda #$20
L827A:
	sta ($03),y
	iny
	cpy #$50
	bne L827A
	lda L7C18
	sta L7C2B
	jmp L089B

n_CLEOS:
	.byte $85,"CLEO",'S'|$80
	.word n_CLEOL
w_CLEOS:
	.word L8294
L8294:
	ldy L7BD4
	stx $12
	ldx L7BE0
L829C:
	lda L7B4C,x
	sta $03
	lda L7B73,x
	sta $04
	lda #$20
L82A8:
	sta ($03),y
	iny
	cpy #$50
	bne L82A8
	ldy #$00
	inx
	cpx #$18
	bne L829C
	lda L7C18
	sta L7C2B
	ldx $12
	jmp L089B

n_CLEARLINE:
	.byte $89,"CLEARLIN",'E'|$80
	.word n_CLEOS
w_CLEARLINE:
	.word L82CF
L82CF:
	ldy L7BE0
	lda L7B4C,y
	sta $03
	lda L7B73,y
	sta $04
	ldy #$00
	lda #$20
L82E0:
	sta ($03),y
	iny
	cpy #$50
	bne L82E0
	lda L7C18
	sta L7C2B
	jmp L089B

n_ICHAR__2:
	.byte $85,"ICHA",'R'|$80
	.word n_CLEARLINE
w_ICHAR__2:
	.word L82FA
L82FA:
	ldy L7BE0
	lda L7B4C,y
	sta $03
	lda L7B73,y
	sta $04
	ldy #$4F
L8309:
	cpy L7BD4
	beq L8318
	dey
	lda ($03),y
	iny
	sta ($03),y
	dey
	jmp L8309

L8318:
	lda #$20
	sta ($03),y
	lda L7C18
	sta L7C2B
	jmp L089B

n_DCHAR__2:
	.byte $85,"DCHA",'R'|$80
	.word n_ICHAR__2
w_DCHAR__2:
	.word L832F
L832F:
	ldy L7BE0
	lda L7B4C,y
	sta $03
	lda L7B73,y
	sta $04
	ldy L7BD4
L833F:
	cpy #$4F
	beq L834D
	iny
	lda ($03),y
	dey
	sta ($03),y
	iny
	jmp L833F

L834D:
	lda #$20
	sta ($03),y
	lda L7C18
	sta L7C2B
	jmp L089B

n_SCREEN_OFFSET:
	.byte $8D,"SCREEN-OFFSE",'T'|$80
	.word n_DCHAR__2
w_SCREEN_OFFSET:
	.word L836C
L836C:
	dex
	dex
	stx $12
	ldy L7BE0
	sec
	lda L7B4C,y
	sta $03
	sbc #$00
	sta $00,x
	lda L7B73,y
	sta $04
	sbc #$20
	sta $01,x
	lda $02,x
	ldy L7C07
	bne L8392
	and #$7F
	jmp L8394

L8392:
	ora #$80
L8394:
	ldy L7BD4
	sta ($03),y
	sta $02,x
	tya
	clc
	adc $00,x
	sta $00,x
	bcc L83A5
	inc $01,x
L83A5:
	ldx $12
	jmp L089B

n_PUTCHAR:
	.byte $87,"PUTCHA",'R'|$80
	.word n_SCREEN_OFFSET
w_PUTCHAR:
	.word DOCOL
	.word w_SCREEN_OFFSET
	.word w_SCR_MEM_ADDR
	.word w_C_store
	.word w_RIGHT__2
	.word w_EXIT
n_GOTOXY:
	.byte $86,"GOTOX",'Y'|$80
	.word n_PUTCHAR
w_GOTOXY:
	.word L83CB
L83CB:
	lda #$0F
	sta $C0B0
	lda $02,x
	cmp #$50
	bcc L83D8
	lda #$4F
L83D8:
	sta L7BD4
	ldy $00,x
	cpy #$18
	bcc L83E3
	ldy #$17
L83E3:
	sty L7BE0
	clc
	adc L7B4C,y
	sta $C0B1
	lda #$0E
	sta $C0B0
	lda L7B73,y
	sbc #$1F
	sta $C0B1
	jmp L09B0

n_LINESTARVE:
	.byte $8A,"LINESTARV",'E'|$80
	.word n_GOTOXY
w_LINESTARVE:
	.word DOCOL
	.word w_CUR_Y
	.word w_at
	.word w_0_eq
	.word w_0BRANCH
	.word .loword(t_841C - *)
	.word w_0
	.word w_ILINE__2
	.word w_EXIT
t_841C:
	.word w_UP__3
	.word w_EXIT
n_VIDON:
	.byte $85,"VIDO",'N'|$80
	.word n_LINESTARVE
w_VIDON:
	.word DOCOL
	.word w_LIT
	.word $C059
	.word w_TWEAK
	.word w_EXIT
n_VIDOFF:
	.byte $86,"VIDOF",'F'|$80
	.word n_VIDON
w_VIDOFF:
	.word DOCOL
	.word w_LIT
	.word $C058
	.word w_TWEAK
	.word w_EXIT
n_WAIT1:
	.byte $85,"WAIT",'1'|$80
	.word n_VIDOFF
w_WAIT1:
	.word L844F
L844F:
	ldy $00,x
L8451:
	dey
	bne L8451
	jmp L09B2

n_CUR_SPEED:
	.byte $89,"CUR-SPEE",'D'|$80
	.word n_WAIT1
w_CUR_SPEED:
	.word DOVAR
L8465:
	.byte $05,$00                  ; ..
n_CUR_TIMER:
	.byte $89,"CUR-TIME",'R'|$80
	.word n_CUR_SPEED
w_CUR_TIMER:
	.word DOVAR
L8475:
	.byte $02,$00                  ; ..
n_CUR_PHASE:
	.byte $89,"CUR-PHAS",'E'|$80
	.word n_CUR_TIMER
w_CUR_PHASE:
	.word DOVAR
L8485:
	.byte $09,$00                  ; ..
n_CUR_LOCS:
	.byte $88,"CUR-LOC",'S'|$80
	.word n_CUR_PHASE
w_CUR_LOCS:
	.word DOVAR
L8494:
	.byte $08,$07,$06,$05,$04,$03,$02,$01 ; ........
	.byte $00,$01,$02,$03,$04,$05,$06,$07 ; ........
n_DO_CUR:
	.byte $86,"DO-CU",'R'|$80
	.word n_CUR_LOCS
w_DO_CUR:
	.word L84AF
L84AF:
	dec L8475
	bpl L84E6
	lda L8465
	sta L8475
	inc L8485
	ldy L8485
	cpy #$10
	bne L84D1
	inc L7C37
	bne L84CC
	inc L7C38
L84CC:
	ldy #$00
	sty L8485
L84D1:
	lda #$0A
	sta $C0B0
	lda L8494,y
	sta $C0B1
	pha
	lda #$0B
	sta $C0B0
	pla
	sta $C0B1
L84E6:
	jmp L089B

n_gt_TERMTYPE:
	.byte $89,">TERMTYP",'E'|$80
	.word n_DO_CUR
w_gt_TERMTYPE:
	.word DOVAR
L84F7:
	.byte $09                      ; .
L84F8:
	.byte $8F                      ; .
n_DISP:
	.byte $84,"DIS",'P'|$80
	.word n_gt_TERMTYPE
w_DISP:
	.word DOCOL
	.word w_DUP
	.word w_CLIT
	.byte $7F
	.word w_gt
	.word w_0BRANCH
	.word .loword(t_851B - *)
	.word w_INVERSE
	.word w_CLIT
	.byte $2B
	.word w_EMIT
	.word w_NORMAL
	.word w_CLIT
	.byte $80
	.word w_dash
t_851B:
	.word w_DUP
	.word w_CLIT
	.byte $20
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_8534 - *)
	.word w_INVERSE
	.word w_CLIT
	.byte $5E
	.word w_EMIT
	.word w_NORMAL
	.word w_CLIT
	.byte $40
	.word w_plus
t_8534:
	.word w_EMIT
	.word w_EXIT
n_INIT_VIDEX:
	.byte $8A,"INIT-VIDE",'X'|$80
	.word n_DISP
w_INIT_VIDEX:
	.word DOCOL
	.word w_CLIT
	.byte $10
	.word w_0
	.word w_paren_DO_end
t_854E:
	.word w_VREG_DEFAULTS
	.word w_I
	.word w_plus
	.word w_C_at
	.word w_I
	.word w_REGISTER
	.word w_C_store
	.word w_paren_LOOP_end
	.word .loword(t_854E - *)
	.word w_0
	.word w_UPDATE_TIMER
	.word w_store
	.word w_EXIT
n_CL:
	.byte $84,"-CL",'-'|$80
	.word n_INIT_VIDEX
w_CL:
	.word DOCOL
	.word w_EXIT
n_CLICK:
	.byte $85,"CLIC",'K'|$80
	.word n_CL
w_CLICK:
	.word L857D
L857D:
	lda $C030
	jmp L089B

n_CL_META:
	.byte $87,"CL-MET",'A'|$80
	.word n_CLICK
w_CL_META:
	.word DOCOL
	.word w_CLIT
	.byte $0F
	.word w_0
	.word w_paren_DO_end
t_8596:
	.word w_I
	.word w_DUP
	.word w_2_star
	.word w_plus
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_8596 - *)
	.word w_CLIT
	.byte $0F
	.word w_0
	.word w_paren_DO_end
t_85AD:
	.word w_I
	.word w_2_star
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_85AD - *)
	.word w_CLIT
	.byte $0F
	.word w_0
	.word w_paren_DO_end
t_85C0:
	.word w_I
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_85C0 - *)
	.word w_EXIT
n_CL_ZAP:
	.byte $86,"CL-ZA",'P'|$80
	.word n_CL_META
w_CL_ZAP:
	.word DOCOL
	.word w_CLIT
	.byte $3C
	.word w_CLIT
	.byte $0A
	.word w_paren_DO_end
t_85DF:
	.word w_I
	.word w_WAIT1
	.word w_CLICK
	.word w_I
	.word w_CLIT
	.byte $50
	.word w_plus
	.word w_2_slash
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_85DF - *)
	.word w_EXIT
n_CL_CR:
	.byte $85,"CL-C",'R'|$80
	.word n_CL_ZAP
w_CL_CR:
	.word DOCOL
	.word w_CLIT
	.byte $28
	.word w_CLIT
	.byte $0A
	.word w_paren_DO_end
t_860A:
	.word w_I
	.word w_DUP
	.word w_DUP
	.word w_CLIT
	.byte $09
	.word w_plus
	.word w_XOR
	.word w_dash
	.word w_CLIT
	.byte $7F
	.word w_AND
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_860A - *)
	.word w_EXIT
n_CL_ESC:
	.byte $86,"CL-ES",'C'|$80
	.word n_CL_CR
w_CL_ESC:
	.word DOCOL
	.word w_CLIT
	.byte $64
	.word w_CLIT
	.byte $46
	.word w_paren_DO_end
t_863B:
	.word w_I
	.word w_CLIT
	.byte $0F
	.word w_AND
	.word w_WAIT1
	.word w_CLICK
	.word w_CLIT
	.byte $64
	.word w_I
	.word w_2_slash
	.word w_dash
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_863B - *)
	.word w_EXIT
n_CL_BL:
	.byte $85,"CL-B",'L'|$80
	.word n_CL_ESC
w_CL_BL:
	.word DOCOL
	.word w_CLIT
	.byte $1E
	.word w_0
	.word w_paren_DO_end
t_866A:
	.word w_I
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_866A - *)
	.word w_EXIT
n_CL_DEL:
	.byte $86,"CL-DE",'L'|$80
	.word n_CL_BL
w_CL_DEL:
	.word DOCOL
	.word w_CLIT
	.byte $0C
	.word w_CLIT
	.byte $07
	.word w_paren_DO_end
t_8689:
	.word w_CLIT
	.byte $08
	.word w_0
	.word w_paren_DO_end
t_8690:
	.word w_J
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_8690 - *)
	.word w_I
	.word w_4
	.word w_0
	.word w_paren_DO_end
t_86A2:
	.word w_DUP
	.word w_RND
	.word w_1_plus
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_86A2 - *)
	.word w_DROP
	.word w_I
	.word w_2_slash
	.word w_1_plus
	.word w_paren_plus_LOOP_end
	.word .loword(t_8689 - *)
	.word w_EXIT
n_CL_CTRL:
	.byte $87,"CL-CTR",'L'|$80
	.word n_CL_DEL
w_CL_CTRL:
	.word DOCOL
	.word w_CLIT
	.byte $0A
	.word w_0
	.word w_paren_DO_end
t_86D1:
	.word w_CLICK
	.word w_CLIT
	.byte $64
	.word w_WAIT1
	.word w_paren_LOOP_end
	.word .loword(t_86D1 - *)
	.word w_CLIT
	.byte $0A
	.word w_CLIT
	.byte $3C
	.word w_paren_DO_end
t_86E4:
	.word w_CLICK
	.word w_I
	.word w_WAIT1
	.word w_LIT
	.word $FFFE
	.word w_paren_plus_LOOP_end
	.word .loword(t_86E4 - *)
	.word w_CLIT
	.byte $14
	.word w_0
	.word w_paren_DO_end
t_86F9:
	.word w_CLICK
	.word w_CLIT
	.byte $0A
	.word w_WAIT1
	.word w_paren_LOOP_end
	.word .loword(t_86F9 - *)
	.word w_EXIT
n_CL_DIGIT:
	.byte $88,"CL-DIGI",'T'|$80
	.word n_CL_CTRL
w_CL_DIGIT:
	.word DOCOL
	.word w_CLIT
	.byte $3C
	.word w_OVER
	.word w_dash
	.word w_2_star
	.word w_2_star
	.word w_2_star
	.word w_2_star
	.word w_CLIT
	.byte $0A
	.word w_0
	.word w_paren_DO_end
t_8729:
	.word w_4
	.word w_RND
	.word w_OVER
	.word w_plus
	.word w_I
	.word w_plus
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_8729 - *)
	.word w_DROP
	.word w_EXIT
n_CL_LC:
	.byte $85,"CL-L",'C'|$80
	.word n_CL_DIGIT
w_CL_LC:
	.word DOCOL
	.word w_CLIT
	.byte $0F
	.word w_3
	.word w_paren_DO_end
t_8752:
	.word w_I
	.word w_4
	.word w_0
	.word w_paren_DO_end
t_875A:
	.word w_DUP
	.word w_WAIT1
	.word w_CLICK
	.word w_paren_LOOP_end
	.word .loword(t_875A - *)
	.word w_DROP
	.word w_2
	.word w_paren_plus_LOOP_end
	.word .loword(t_8752 - *)
	.word w_EXIT
n_CL_CAP:
	.byte $86,"CL-CA",'P'|$80
	.word n_CL_LC
w_CL_CAP:
	.word DOCOL
	.word w_CLIT
	.byte $28
	.word w_CLIT
	.byte $1C
	.word w_paren_DO_end
t_8781:
	.word w_I
	.word w_4
	.word w_0
	.word w_paren_DO_end
t_8789:
	.word w_CLICK
	.word w_DUP
	.word w_WAIT1
	.word w_paren_LOOP_end
	.word .loword(t_8789 - *)
	.word w_DROP
	.word w_2
	.word w_paren_plus_LOOP_end
	.word .loword(t_8781 - *)
	.word w_EXIT
n_CL_OTHER:
	.byte $88,"CL-OTHE",'R'|$80
	.word n_CL_CAP
w_CL_OTHER:
	.word DOCOL
	.word w_CLIT
	.byte $14
	.word w_CLIT
	.byte $0A
	.word w_paren_DO_end
t_87B2:
	.word w_I
	.word w_4
	.word w_0
	.word w_paren_DO_end
t_87BA:
	.word w_CLICK
	.word w_DUP
	.word w_WAIT1
	.word w_paren_LOOP_end
	.word .loword(t_87BA - *)
	.word w_DROP
	.word w_paren_LOOP_end
	.word .loword(t_87B2 - *)
	.word w_EXIT
n_CL__2:
	.byte $82,"C",'L'|$80
	.word n_CL_OTHER
w_CL__2:
	.word DOCOL
	.word w_DUP
	.word w_DUP
	.word w_CLIT
	.byte $7F
	.word w_gt
	.word w_0BRANCH
	.word .loword(t_87E7 - *)
	.word w_CL_META
	.word w_CLIT
	.byte $7F
	.word w_AND
t_87E7:
	.word w_3
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_87F9 - *)
	.word w_DROP
	.word w_CL_ZAP
	.word w_BRANCH
	.word .loword(t_88A7 - *)
t_87F9:
	.word w_CLIT
	.byte $0D
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_880C - *)
	.word w_DROP
	.word w_CL_CR
	.word w_BRANCH
	.word .loword(t_88A7 - *)
t_880C:
	.word w_CLIT
	.byte $1B
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_881F - *)
	.word w_DROP
	.word w_CL_ESC
	.word w_BRANCH
	.word .loword(t_88A7 - *)
t_881F:
	.word w_BL
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_8831 - *)
	.word w_DROP
	.word w_CL_BL
	.word w_BRANCH
	.word .loword(t_88A7 - *)
t_8831:
	.word w_CLIT
	.byte $7F
	.word w_OVER
	.word w_eq
	.word w_0BRANCH
	.word .loword(t_8844 - *)
	.word w_DROP
	.word w_CL_DEL
	.word w_BRANCH
	.word .loword(t_88A7 - *)
t_8844:
	.word w_DUP
	.word w_CLIT
	.byte $20
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_8855 - *)
	.word w_CL_CTRL
	.word w_BRANCH
	.word .loword(t_88A5 - *)
t_8855:
	.word w_DUP
	.word w_CLIT
	.byte $2F
	.word w_gt
	.word w_OVER
	.word w_CLIT
	.byte $3A
	.word w_lt
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_886F - *)
	.word w_CL_DIGIT
	.word w_BRANCH
	.word .loword(t_88A5 - *)
t_886F:
	.word w_DUP
	.word w_CLIT
	.byte $40
	.word w_gt
	.word w_OVER
	.word w_CLIT
	.byte $5B
	.word w_lt
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_8889 - *)
	.word w_CL_CAP
	.word w_BRANCH
	.word .loword(t_88A5 - *)
t_8889:
	.word w_DUP
	.word w_CLIT
	.byte $60
	.word w_gt
	.word w_OVER
	.word w_CLIT
	.byte $7B
	.word w_lt
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_88A3 - *)
	.word w_CL_LC
	.word w_BRANCH
	.word .loword(t_88A5 - *)
t_88A3:
	.word w_CL_OTHER
t_88A5:
	.word w_DROP
t_88A7:
	.word w_KEYGO
	.word w_OFF
	.word w_EXIT
n_ERROR_SOUND:
	.byte $8B,"ERROR-SOUN",'D'|$80
	.word n_CL__2
w_ERROR_SOUND:
	.word DOCOL
	.word w_3
	.word w_0
	.word w_paren_DO_end
t_88C3:
	.word w_3
	.word w_CLIT
	.byte $28
	.word w_paren_DO_end
t_88CA:
	.word w_I
	.word w_WAIT1
	.word w_CLICK
	.word w_I
	.word w_CLIT
	.byte $14
	.word w_plus
	.word w_2_slash
	.word w_WAIT1
	.word w_CLICK
	.word w_1__2
	.word w_paren_plus_LOOP_end
	.word .loword(t_88CA - *)
	.word w_paren_LOOP_end
	.word .loword(t_88C3 - *)
	.word w_EXIT
n_OFF_SOUND:
	.byte $89,"OFF-SOUN",'D'|$80
	.word n_ERROR_SOUND
w_OFF_SOUND:
	.word DOCOL
	.word w_CLIT
	.byte $C8
	.word w_CLIT
	.byte $0A
	.word w_paren_DO_end
t_88FF:
	.word w_CLICK
	.word w_I
	.word w_WAIT1
	.word w_CLICK
	.word w_CLICK
	.word w_I
	.word w_2_slash
	.word w_WAIT1
	.word w_3
	.word w_paren_plus_LOOP_end
	.word .loword(t_88FF - *)
	.word w_EXIT
n_ON_SOUND:
	.byte $88,"ON-SOUN",'D'|$80
	.word n_OFF_SOUND
w_ON_SOUND:
	.word DOCOL
	.word w_CLIT
	.byte $0A
	.word w_CLIT
	.byte $C8
	.word w_paren_DO_end
t_892C:
	.word w_CLICK
	.word w_I
	.word w_WAIT1
	.word w_CLICK
	.word w_CLICK
	.word w_I
	.word w_2_slash
	.word w_WAIT1
	.word w_LIT
	.word $FFFD
	.word w_paren_plus_LOOP_end
	.word .loword(t_892C - *)
	.word w_EXIT
n_BOOL_SOUND:
	.byte $8A,"BOOL-SOUN",'D'|$80
	.word n_ON_SOUND
w_BOOL_SOUND:
	.word DOCOL
	.word w_0BRANCH
	.word .loword(t_895F - *)
	.word w_ON_SOUND
	.word w_BRANCH
	.word .loword(t_8961 - *)
t_895F:
	.word w_OFF_SOUND
t_8961:
	.word w_EXIT
n_KBD:
	.byte $85,"-KBD",'-'|$80
	.word n_BOOL_SOUND
w_KBD:
	.word DOCOL
	.word w_EXIT
n_KEYCMDS:
	.byte $87,"KEYCMD",'S'|$80
	.word n_KBD
w_KEYCMDS:
	.word DOVAR
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $1B,$80,$BB,$88,$C5,$81,$99,$81 ; ..;.E...
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$60,$91,$BB,$88,$BB,$88 ; ;.`.;.;.
	.byte $BB,$88,$7A,$80,$BB,$88,$BB,$88 ; ;.z.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $AD,$91,$BB,$88,$BB,$88,$BB,$88 ; -.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $97,$91,$BB,$88,$BB,$88,$BB,$88 ; ..;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$30,$93,$BB,$88 ; ;.;.0.;.
	.byte $BB,$88,$6B,$77,$BB,$88,$BB,$88 ; ;.kw;.;.
	.byte $BB,$88,$24,$91,$BB,$88,$BB,$88 ; ;.$.;.;.
	.byte $F6,$90,$BB,$88,$50,$90,$BB,$88 ; v.;.P.;.
	.byte $E2,$92,$BC,$7D,$C6,$91,$D7,$90 ; b.<}F.W.
	.byte $BB,$88,$BB,$88,$7E,$91,$BB,$88 ; ;.;.~.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $BB,$88,$BB,$88,$30,$93,$BB,$88 ; ;.;.0.;.
	.byte $BB,$88,$6B,$77,$BB,$88,$BB,$88 ; ;.kw;.;.
	.byte $BB,$88,$24,$91,$BB,$88,$BB,$88 ; ;.$.;.;.
	.byte $F6,$90,$BB,$88,$50,$90,$BB,$88 ; v.;.P.;.
	.byte $E2,$92,$BC,$7D,$C6,$91,$D7,$90 ; b.<}F.W.
	.byte $BB,$88,$BB,$88,$7E,$91,$BB,$88 ; ;.;.~.;.
	.byte $BB,$88,$BB,$88,$BB,$88,$BB,$88 ; ;.;.;.;.
	.byte $6F,$D0,$0D,$8E,$12,$18,$09,$0C ; oP......
	.byte $00,$BE,$42,$5C,$0D,$E2,$0E,$E9 ; .>B\.b.i
	.byte $6F,$F8,$0D,$50,$0C,$8A  ; ox.P..
	.byte "THIS-ENTR"
	.byte $D9,$6C,$72,$37,$0E,$1A,$70,$D0 ; Ylr7..pP
	.byte $0D,$3D,$70,$D7,$0C,$50,$0C,$86 ; .=pW.P..
	.byte "?ENTR"
	.byte $D9,$90,$72,$37,$0E,$9D,$72,$80 ; Y.r7..r.
	.byte $0D,$E9,$0D,$18,$09,$0E,$00,$F7 ; .i.....w
	.byte $0E,$32,$70,$94,$0D,$03,$0F,$F9 ; .2p....y
	.byte $08,$06,$00,$5C,$0D,$E2,$0E,$50 ; ...\.b.P
	.byte $0C,$88                  ; ..
	.byte "OPEN-DI"
	.byte $D2,$A9,$72,$37,$0E,$78,$72,$67 ; R)r7.xrg
	.byte $44,$8E,$12,$B6,$0C,$18,$09,$4B ; D..6...K
	.byte $00,$E9,$6F,$F8,$0D,$4C,$72,$8E ; .iox.Lr.
	.byte $12,$B6,$0C,$18,$09,$3D,$00,$3D ; .6...=.=
	.byte $70,$BE,$08,$23,$D7,$0C,$E9,$0D ; p>.#W.i.
	.byte $F4,$6F,$F8,$0D,$3D,$70,$BE,$08 ; tox.=p>.
	.byte $24,$D7,$0C,$E9,$0D,$02,$70,$F8 ; $W.i..px
	.byte $0D,$3D,$70,$BE,$08,$25,$D7,$0C ; .=p>.%W.
	.byte $D0,$0D,$0F,$70,$F8,$0D,$22,$0F ; P..px.".
	.byte $1A,$70                  ; .p
n_GETKEY:
	.byte $86,"GETKE",'Y'|$80
	.word $8916
w_GETKEY:
	.word L8B2D
L8B2D:
	lda $C010
	lda $C000
	jmp L0C1C

n_TERM_ESC:
	.byte $88,"TERM-ES",'C'|$80
	.word n_GETKEY
w_TERM_ESC:
	.word DOVAR
	.byte $1C,$00                  ; ..
n_TERM_ESC_TYPED:
	.byte $8E,"TERM-ESC-TYPE",'D'|$80
	.word n_TERM_ESC
w_TERM_ESC_TYPED:
	.word DOVAR
	.byte $00,$00                  ; ..
n_NOKEY_q_0EXIT:
	.byte $8B,"NOKEY?0EXI",'T'|$80
	.word n_TERM_ESC_TYPED
w_NOKEY_q_0EXIT:
	.word L8B6A
L8B6A:
	lda $C000
	bpl L8B72
	jmp L089B

L8B72:
	pla
	sta IP
	pla
	sta $0C
	jmp L0EE8

n_GETKEY__2:
	.byte $86,"GETKE",'Y'|$80
	.word n_KEYCMDS
w_GETKEY__2:
	.word L8B86
L8B86:
	lda $C010
	lda $C000
	jmp L0C1C

n_TERM_ESC__2:
	.byte $88,"TERM-ES",'C'|$80
	.word n_GETKEY__2
w_TERM_ESC__2:
	.word DOVAR
	.byte $1C,$00                  ; ..
n_TERM_ESC_TYPED__2:
	.byte $8E,"TERM-ESC-TYPE",'D'|$80
	.word n_TERM_ESC__2
w_TERM_ESC_TYPED__2:
	.word DOVAR
	.byte $00,$00                  ; ..
n_NOKEY_q_0EXIT__2:
	.byte $8B,"NOKEY?0EXI",'T'|$80
	.word n_TERM_ESC_TYPED__2
w_NOKEY_q_0EXIT__2:
	.word L8BC3
L8BC3:
	lda $C000
	bpl L8BCB
	jmp L089B

L8BCB:
	pla
	sta IP
	pla
	sta $0C
	jmp L0EE8

n_KBD_gt:
	.byte $84,"KBD",'>'|$80
	.word n_NOKEY_q_0EXIT__2
w_KBD_gt:
	.word DOCOL
	.word w_NOKEY_q_0EXIT__2
	.word w_GETKEY__2
	.word w_1
	.word w_BUTTON
	.word w_0BRANCH
	.word .loword(t_8BF9 - *)
	.word w_0
	.word w_SWAP
	.word w_2_star
	.word w_KEYCMDS
	.word w_plus
	.word w_at
	.word w_EXECUTE
	.word w_EXIT
t_8BF9:
	.word w_0
	.word w_BUTTON
	.word w_0BRANCH
	.word .loword(t_8C06 - *)
	.word w_CLIT
	.byte $80
	.word w_OR
t_8C06:
	.word w_1
	.word w_EXIT
n_POLL_KBD:
	.byte $88,"POLL-KB",'D'|$80
	.word n_KBD_gt
w_POLL_KBD:
	.word DOCOL
	.word w_q_UPDATE_VIDEX
	.word w_DO_CUR
	.word w_KBD_gt
	.word w_0BRANCH
	.word .loword(t_8C25 - *)
	.word w_CL__2
	.word w_gt_MODEM
t_8C25:
	.word w_EXIT
n_INIT_KBD:
	.byte $88,"INIT-KB",'D'|$80
	.word n_POLL_KBD
w_INIT_KBD:
	.word DOCOL
	.word w_0
	.word w_TERM_ESC_TYPED__2
	.word w_store
	.word w_EXIT
n_H19:
	.byte $85,"-H19",'-'|$80
	.word n_INIT_KBD
w_H19:
	.word DOCOL
	.word w_EXIT
n_colon_CASE:
	.byte $85,":CAS",'E'|$80
	.word n_H19
w_colon_CASE:
	.word DOCOL
	.word w_lt_BUILDS
	.word w_rbrack
	.word w_paren_semi_CODE_end
L8C58:
	lda $00,x
	asl a
	tay
	iny
	iny
	iny
	iny
	lda (W),y
	pha
	iny
	lda (W),y
	sta $0F
	pla
	sta W
	ldy #$00
	inx
	inx
	jmp $000D

n_CASE_semi:
	.byte $C5,"CASE",';'|$80
	.word n_colon_CASE
w_CASE_semi:
	.word DOCOL
	.word w_lbrack
	.word w_EXIT
n_H19_MODE:
	.byte $88,"H19-MOD",'E'|$80
	.word n_CASE_semi
w_H19_MODE:
	.word DOVAR
	.byte $00,$00                  ; ..
n_H19_ROW:
	.byte $87,"H19-RO",'W'|$80
	.word n_H19_MODE
w_H19_ROW:
	.word DOVAR
	.byte $20,$00                  ;  .
n_H19_ALTERNATE:
	.byte $8D,"H19-ALTERNAT",'E'|$80
	.word n_H19_ROW
w_H19_ALTERNATE:
	.word DOVAR
	.byte $00,$00                  ; ..
n_ALTERNATE_START:
	.byte $8F,"ALTERNATE-STAR",'T'|$80
	.word n_H19_ALTERNATE
w_ALTERNATE_START:
	.word DOCOL
	.word w_1
	.word w_H19_ALTERNATE
	.word w_store
	.word w_EXIT
n_ALTERNATE_END:
	.byte $8D,"ALTERNATE-EN",'D'|$80
	.word n_ALTERNATE_START
w_ALTERNATE_END:
	.word DOCOL
	.word w_0
	.word w_H19_ALTERNATE
	.word w_store
	.word w_EXIT
n_CLEARSCREEN:
	.byte $8B,"CLEARSCREE",'N'|$80
	.word n_ALTERNATE_END
w_CLEARSCREEN:
	.word DOCOL
	.word w_TOP__2
	.word w_CLEOS
	.word w_EXIT
n_IDENTIFY:
	.byte $88,"IDENTIF",'Y'|$80
	.word n_CLEARSCREEN
w_IDENTIFY:
	.word DOCOL
	.word w_CLIT
	.byte $1B
	.word w_gt_MODEM
	.word w_CLIT
	.byte $2F
	.word w_gt_MODEM
	.word w_CLIT
	.byte $5A
	.word w_gt_MODEM
	.word w_EXIT
n_REFRESH:
	.byte $87,"REFRES",'H'|$80
	.word n_IDENTIFY
w_REFRESH:
	.word DOCOL
	.word w_CLIT
	.byte $0C
	.word w_gt_MODEM
	.word w_EXIT
n_H19_CURADDR:
	.byte $8B,"H19-CURADD",'R'|$80
	.word n_REFRESH
w_H19_CURADDR:
	.word DOCOL
	.word w_2
	.word w_H19_MODE
	.word w_store
	.word w_EXIT
n_H19_CURADDR1:
	.byte $8C,"H19-CURADDR",'1'|$80
	.word n_H19_CURADDR
w_H19_CURADDR1:
	.word DOCOL
	.word w_H19_ROW
	.word w_store
	.word w_3
	.word w_H19_MODE
	.word w_store
	.word w_EXIT
n_H19_CURADDR2:
	.byte $8C,"H19-CURADDR",'2'|$80
	.word n_H19_CURADDR1
w_H19_CURADDR2:
	.word DOCOL
	.word w_BL
	.word w_dash
	.word w_H19_ROW
	.word w_at
	.word w_BL
	.word w_dash
	.word w_GOTOXY
	.word w_0
	.word w_H19_MODE
	.word w_store
	.word w_EXIT
n_H19_ESC:
	.byte $87,"H19-ES",'C'|$80
	.word n_H19_CURADDR2
w_H19_ESC:
	.word DOCOL
	.word w_1
	.word w_H19_MODE
	.word w_store
	.word w_EXIT
n_H19_ESC_TABLE:
	.byte $8D,"H19-ESC-TABL",'E'|$80
	.word n_H19_ESC
w_H19_ESC_TABLE:
	.word L8C58
	.byte $00,$00,$AC,$7C,$99,$81,$C5,$81 ; ..,|..E.
	.byte $7A,$80,$1B,$80,$F5,$8C,$C3,$8C ; z...u.C.
	.byte $DD,$8C,$F9,$7F,$0A,$84,$92,$82 ; ].y.....
	.byte $66,$82,$D1,$7F,$E9,$7F,$2D,$83 ; f.Q.i.-.
	.byte $C2,$7C,$2D,$83,$AC,$7C,$C2,$7C ; B|-.,|B|
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$3C,$8D,$08,$8D ; ....<...
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$DB,$7C,$F3,$7C,$85,$12 ; ..[|s|..
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12                  ; ..
n_H19_DO_ESC:
	.byte $8A,"H19-DO-ES",'C'|$80
	.word n_H19_ESC_TABLE
w_H19_DO_ESC:
	.word DOCOL
	.word w_H19_MODE
	.word w_OFF
	.word w_CLIT
	.byte $7F
	.word w_AND
	.word w_DUP
	.word w_CLIT
	.byte $40
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_8E59 - *)
	.word w_DROP
	.word w_EXIT
t_8E59:
	.word w_CLIT
	.byte $40
	.word w_dash
	.word w_H19_ESC_TABLE
	.word w_EXIT
n_H19_CTRL_TABLE:
	.byte $8E,"H19-CTRL-TABL",'E'|$80
	.word n_H19_DO_ESC
w_H19_CTRL_TABLE:
	.word L8C58
	.byte $00,$00,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $01,$81,$1B,$80,$FB,$81,$C5,$81 ; ....{.E.
	.byte $C5,$81,$C5,$81,$73,$81,$F3,$7C ; E.E.s.s|
	.byte $DB,$7C,$85,$12,$85,$12,$85,$12 ; [|......
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $85,$12,$85,$12,$85,$12,$85,$12 ; ........
	.byte $94,$8D,$63,$1B,$85,$12,$85,$12 ; ..c.....
	.byte $85,$12                  ; ..
n_H19_NORMAL:
	.byte $8A,"H19-NORMA",'L'|$80
	.word n_H19_CTRL_TABLE
w_H19_NORMAL:
	.word DOCOL
	.word w_DUP
	.word w_CLIT
	.byte $20
	.word w_lt
	.word w_0BRANCH
	.word .loword(t_8ED7 - *)
	.word w_H19_CTRL_TABLE
	.word w_BRANCH
	.word .loword(t_8EE3 - *)
t_8ED7:
	.word w_INS
	.word w_at
	.word w_0BRANCH
	.word .loword(t_8EE1 - *)
	.word w_ICHAR__2
t_8EE1:
	.word w_PUTCHAR
t_8EE3:
	.word w_EXIT
n_H19_MODE_TABLE:
	.byte $8E,"H19-MODE-TABL",'E'|$80
	.word n_H19_NORMAL
w_H19_MODE_TABLE:
	.word L8C58
	.byte $00,$00,$C4,$8E,$3F,$8E,$55,$8D ; ..D.?.U.
	.byte $72,$8D                  ; r.
n_gt_H19:
	.byte $84,">H1",'9'|$80
	.word n_H19_MODE_TABLE
w_gt_H19:
	.word DOCOL
	.word w_H19_MODE
	.word w_at
	.word w_H19_MODE_TABLE
	.word w_EXIT
n_gt_H19D:
	.byte $85,">H19",'D'|$80
	.word n_gt_H19
w_gt_H19D:
	.word DOCOL
	.word w_DUP
	.word w_DISP
	.word w_gt_H19
	.word w_EXIT
n_DISPING:
	.byte $87,"DISPIN",'G'|$80
	.word n_gt_H19D
w_DISPING:
	.word DOVAR
	.byte $00,$00                  ; ..
n_INIT_H19:
	.byte $88,"INIT-H1",'9'|$80
	.word n_DISPING
w_INIT_H19:
	.word DOCOL
	.word w_0
	.word w_H19_MODE
	.word w_store
	.word w_EXIT_INSERT
	.word w_EXIT_STANDOUT
	.word w_ALTERNATE_END
	.word w_DISPING
	.word w_at
	.word w_0BRANCH
	.word .loword(t_8F5C - *)
	.word w_LIT
	.word $8F1D
	.word w_BRANCH
	.word .loword(t_8F60 - *)
t_8F5C:
	.word w_LIT
	.word $8F0B
t_8F60:
	.word w_CFA
	.word w_gt_TERMTYPE
	.word w_store
	.word w_EXIT
n_PRINTER__2:
	.byte $89,"-PRINTER",'-'|$80
	.word n_INIT_H19
w_PRINTER__2:
	.word DOCOL
	.word w_EXIT
n_PSLOT:
	.byte $85,"PSLO",'T'|$80
	.word n_PRINTER__2
w_PSLOT:
	.word DOCON
	.word $0001
n_PRINTER_EMIT:
	.byte $8C,"PRINTER-EMI",'T'|$80
	.word n_PSLOT
w_PRINTER_EMIT:
	.word DOCOL
	.word w_1
	.word w_PR_num
	.word w_paren_EMIT_end
	.word w_0
	.word w_PR_num
	.word w_EXIT
n_PRINTER_TYPE:
	.byte $8C,"PRINTER-TYP",'E'|$80
	.word n_PRINTER_EMIT
w_PRINTER_TYPE:
	.word DOCOL
	.word w_1
	.word w_PR_num
	.word w_0
	.word w_paren_DO_end
t_8FBA:
	.word w_COUNT
	.word w_paren_EMIT_end
	.word w_paren_LOOP_end
	.word .loword(t_8FBA - *)
	.word w_0
	.word w_PR_num
	.word w_DROP
	.word w_EXIT
n_PRINTER_LF_q:
	.byte $8B,"PRINTER-LF",'?'|$80
	.word n_PRINTER_TYPE
w_PRINTER_LF_q:
	.word DOVAR
	.byte $00,$00                  ; ..
n_PRINTER_CR:
	.byte $8A,"PRINTER-C",'R'|$80
	.word n_PRINTER_LF_q
w_PRINTER_CR:
	.word DOCOL
	.word w_CLIT
	.byte $0D
	.word w_PRINTER_EMIT
	.word w_PRINTER_LF_q
	.word w_at
	.word w_0BRANCH
	.word .loword(t_8FFD - *)
	.word w_CLIT
	.byte $0A
	.word w_PRINTER_EMIT
t_8FFD:
	.word w_EXIT
n_TERM:
	.byte $86,"-TERM",'-'|$80
	.word n_PRINTER_CR
w_TERM:
	.word DOCOL
	.word w_EXIT
n_gt_TERM:
	.byte $85,">TER",'M'|$80
	.word n_TERM
w_gt_TERM:
	.word L9016
L9016:
	lda L84F7
	sta W
	lda L84F8
	sta $0F
	jmp $000D

n_TERM__2:
	.byte $84,"TER",'M'|$80
	.word n_gt_TERM
w_TERM__2:
	.word DOCOL
	.word w_VIDON
t_902E:
	.word w_POLL_KBD
	.word w_MBUFF_gt
	.word w_0BRANCH
	.word .loword(t_903C - *)
	.word w_gt_TERM
	.word w_BRANCH
	.word .loword(t_903E - *)
t_903C:
	.word w_RELAX
t_903E:
	.word w_BRANCH
	.word .loword(t_902E - *)
	.word w_EXIT
n_INIT_TERM:
	.byte $89,"INIT-TER",'M'|$80
	.word n_TERM__2
w_INIT_TERM:
	.word DOCOL
	.word w_INIT_MODEM
	.word w_INIT_VIDEX
	.word w_INIT_KBD
	.word w_INIT_H19
	.word w_HOME
	.word w_TOP__2
	.word w_CLEOS
	.word w_UPDATE_VIDEX
	.word w_VIDON
	.word w_EXIT
n_TERMINAL:
	.byte $88,"TERMINA",'L'|$80
	.word n_INIT_TERM
w_TERMINAL:
	.word DOCOL
	.word w_INIT_TERM
	.word w_TERM__2
	.word w_EXIT
n_TERMI:
	.byte $85,"TERM",'I'|$80
	.word n_TERMINAL
w_TERMI:
	.word DOCOL
	.word w_INIT_MODEM
	.word w_TERM__2
	.word w_EXIT
n_BIND_TO:
	.byte $87,"BIND-T",'O'|$80
	.word n_TERMI
w_BIND_TO:
	.word DOCOL
	.word w_tick
	.word w_CFA
	.word w_SWAP
	.word w_CLIT
	.byte $7F
	.word w_AND
	.word w_DUP
	.word w_CLIT
	.byte $40
	.word w_gt
	.word w_OVER
	.word w_CLIT
	.byte $5B
	.word w_lt
	.word w_AND
	.word w_0BRANCH
	.word .loword(t_90C3 - *)
	.word w_2DUP
	.word w_CLIT
	.byte $20
	.word w_plus
	.word w_2_star
	.word w_KEYCMDS
	.word w_plus
	.word w_store
t_90C3:
	.word w_2_star
	.word w_KEYCMDS
	.word w_plus
	.word w_store
	.word w_EXIT
n_SETWRAP:
	.byte $87,"SETWRA",'P'|$80
	.word n_BIND_TO
w_SETWRAP:
	.word DOCOL
	.word w_0
	.word w_BUTTON
	.word w_DUP
	.word w_BOOL_SOUND
	.word w_WRAPMODE
	.word w_store
	.word w_EXIT
n_PRINT_SCREEN:
	.byte $8C,"PRINT-SCREE",'N'|$80
	.word n_SETWRAP
w_PRINT_SCREEN:
	.word DOCOL
	.word w_CLIT
	.byte $18
	.word w_0
	.word w_paren_DO_end
t_90FF:
	.word w_SCREEN__2
	.word w_I
	.word w_SCR_WIDTH
	.word w_star
	.word w_plus
	.word w_SCR_WIDTH
	.word w_TRAILING
	.word w_PRINTER_TYPE
	.word w_PRINTER_CR
	.word w_paren_LOOP_end
	.word .loword(t_90FF - *)
	.word w_EXIT
n_SET_MINPUT:
	.byte $8A,"SET-MINPU",'T'|$80
	.word n_PRINT_SCREEN
w_SET_MINPUT:
	.word DOCOL
	.word w_0
	.word w_BUTTON
	.word w_DUP
	.word w_BOOL_SOUND
	.word w_MINPUT
	.word w_store
	.word w_EXIT
n_WAIT_FOR_CHAR:
	.byte $8D,"WAIT-FOR-CHA",'R'|$80
	.word n_SET_MINPUT
w_WAIT_FOR_CHAR:
	.word DOCOL
t_9146:
	.word w_POLL_KBD
	.word w_MBUFF_gt
	.word w_0BRANCH
	.word .loword(t_9146 - *)
	.word w_gt_TERM
	.word w_EXIT
n_EMPTY_MBUFF:
	.byte $8B,"EMPTY-MBUF",'F'|$80
	.word n_WAIT_FOR_CHAR
w_EMPTY_MBUFF:
	.word DOCOL
t_9162:
	.word w_MBUFF_gt
	.word w_0BRANCH
	.word .loword(t_9170 - *)
	.word w_gt_TERM
	.word w_POLL_KBD
	.word w_BRANCH
	.word .loword(t_9162 - *)
t_9170:
	.word w_EXIT
n_ZAP_MBUFF:
	.byte $89,"ZAP-MBUF",'F'|$80
	.word n_EMPTY_MBUFF
w_ZAP_MBUFF:
	.word DOCOL
	.word w_MBUFF_IN
	.word w_at
	.word w_MBUFF_OUT
	.word w_store
	.word w_EXIT
n_BUMP_MBUFF:
	.byte $8A,"BUMP-MBUF",'F'|$80
	.word n_ZAP_MBUFF
w_BUMP_MBUFF:
	.word DOCOL
	.word w_1
	.word w_MBUFF_OUT
	.word w_plus_store
	.word w_EXIT
n_UNDER_CUR:
	.byte $89,"UNDER-CU",'R'|$80
	.word n_BUMP_MBUFF
w_UNDER_CUR:
	.word DOCOL
	.word w_SCREEN_OFFSET
	.word w_SCR_MEM_ADDR
	.word w_C_at
	.word w_SWAP
	.word w_DROP
	.word w_1
	.word w_EXIT
n_SETVID:
	.byte $86,"SETVI",'D'|$80
	.word n_UNDER_CUR
w_SETVID:
	.word DOCOL
	.word w_0
	.word w_BUTTON
	.word w_DUP
	.word w_BOOL_SOUND
	.word w_0BRANCH
	.word .loword(t_91DA - *)
	.word w_VIDON
	.word w_BRANCH
	.word .loword(t_91DC - *)
t_91DA:
	.word w_VIDOFF
t_91DC:
	.word w_EXIT
n_VEMIT:
	.byte $87,"-VEMIT",'-'|$80
	.word n_SETVID
w_VEMIT:
	.word DOCOL
	.word w_EXIT
n_VCR:
	.byte $83,"VC",'R'|$80
	.word n_VEMIT
w_VCR:
	.word DOCOL
	.word w_CLIT
	.byte $0D
	.word w_EMIT
	.word w_CLIT
	.byte $0A
	.word w_EMIT
	.word w_RELAX
	.word w_q_UPDATE_VIDEX_store
	.word w_EXIT
n_VEMIT__2:
	.byte $85,"VEMI",'T'|$80
	.word n_VCR
w_VEMIT__2:
	.word DOCOL
	.word w_gt_TERM
	.word w_1
	.word w_OUT
	.word w_plus_store
	.word w_EXIT
n_KBD_gt_CL:
	.byte $86,"KBD>C",'L'|$80
	.word n_VEMIT__2
w_KBD_gt_CL:
	.word DOCOL
	.word w_KBD_gt
	.word w_DUP
	.word w_0BRANCH
	.word .loword(t_9231 - *)
	.word w_SWAP
	.word w_CL__2
	.word w_SWAP
t_9231:
	.word w_EXIT
n_VUNDERCUR:
	.byte $89,"VUNDERCU",'R'|$80
	.word n_KBD_gt_CL
w_VUNDERCUR:
	.word DOCOL
	.word w_SCREEN_OFFSET
	.word w_SCR_MEM_ADDR
	.word w_C_at
	.word w_CLIT
	.byte $7F
	.word w_AND
	.word w_EXIT
n_VON:
	.byte $83,"VO",'N'|$80
	.word n_VUNDERCUR
w_VON:
	.word DOCOL
	.word w_LIT
	.word $9223
	.word w_CFA
	.word w_lt_KBD_gt_gt
	.word w_store
	.word w_LIT
	.word $84AF
	.word w_CFA
	.word w_lt_DOCUR_gt
	.word w_store
	.word w_LIT
	.word $9241
	.word w_CFA
	.word w_lt_UNDERCUR_gt
	.word w_store
	.word w_LIT
	.word $920E
	.word w_CFA
	.word w_lt_EMIT_gt
	.word w_store
	.word w_LIT
	.word $91F4
	.word w_CFA
	.word w_lt_CR_gt
	.word w_store
	.word w_VIDON
	.word w_EXIT
n_VOFF:
	.byte $84,"VOF",'F'|$80
	.word n_VON
w_VOFF:
	.word DOCOL
	.word w_LIT
	.word $4139
	.word w_CFA
	.word w_lt_CR_gt
	.word w_store
	.word w_LIT
	.word $40C3
	.word w_CFA
	.word w_lt_EMIT_gt
	.word w_store
	.word w_LIT
	.word $79A4
	.word w_CFA
	.word w_lt_ESCKEY_gt
	.word w_store
	.word w_LIT
	.word $78DE
	.word w_CFA
	.word w_lt_UNDERCUR_gt
	.word w_store
	.word w_LIT
	.word $78B3
	.word w_CFA
	.word w_lt_DOCUR_gt
	.word w_store
	.word w_LIT
	.word $7899
	.word w_CFA
	.word w_lt_KBD_gt_gt
	.word w_store
	.word w_VIDOFF
	.word w_EXIT
n_ENTER_TERM:
	.byte $8A,"ENTER-TER",'M'|$80
	.word n_VOFF
w_ENTER_TERM:
	.word DOCOL
	.word w_DROP
	.word w_0
	.word w_BUTTON
	.word w_DUP
	.word w_BOOL_SOUND
	.word w_0BRANCH
	.word .loword(t_930B - *)
	.word w_VOFF
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 10,"[Terminal]"
	.word w_CR
	.word w_TI
	.word w_BRANCH
	.word .loword(t_9320 - *)
t_930B:
	.word w_VON
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 10,"[Terminal]"
	.word w_CR
	.word w_TERMI
t_9320:
	.word w_EXIT
n_ENTER_FORTH:
	.byte $8B,"ENTER-FORT",'H'|$80
	.word n_ENTER_TERM
w_ENTER_FORTH:
	.word DOCOL
	.word w_2DROP
	.word w_0
	.word w_BUTTON
	.word w_DUP
	.word w_BOOL_SOUND
	.word w_0BRANCH
	.word .loword(t_9346 - *)
	.word w_VOFF
	.word w_BRANCH
	.word .loword(t_9348 - *)
t_9346:
	.word w_VON
t_9348:
	.word w_CR
	.word w_paren_dot_quote_end
	.byte 7,"[Forth]"
	.word w_QUIT
	.word w_EXIT
n_UL:
	.byte $84,"-UL",'-'|$80
	.word n_ENTER_FORTH
w_UL:
	.word DOCOL
	.word w_EXIT
n_FLUSH_MBUFF:
	.byte $8B,"FLUSH-MBUF",'F'|$80
	.word n_UL
w_FLUSH_MBUFF:
	.word DOCOL
t_9373:
	.word w_MBUFF_gt
	.word w_0BRANCH
	.word .loword(t_937F - *)
	.word w_gt_TERM
	.word w_BRANCH
	.word .loword(t_9373 - *)
t_937F:
	.word w_EXIT
n_UL_EMIT:
	.byte $87,"UL-EMI",'T'|$80
	.word n_FLUSH_MBUFF
w_UL_EMIT:
	.word DOCOL
	.word w_CLIT
	.byte $7F
	.word w_AND
	.word w_DUP
	.word w_paren_EMIT_end
	.word w_gt_MODEM
	.word w_FLUSH_MBUFF
	.word w_q_UPDATE_VIDEX
	.word w_EXIT
n_UL_CR:
	.byte $85,"UL-C",'R'|$80
	.word n_UL_EMIT
w_UL_CR:
	.word DOCOL
	.word w_CLIT
	.byte $0D
	.word w_EMIT
	.word w_EXIT
n_UL_KEY:
	.byte $86,"UL-KE",'Y'|$80
	.word n_UL_CR
w_UL_KEY:
	.word DOCOL
t_93BA:
	.word w_FLUSH_MBUFF
	.word w_q_UPDATE_VIDEX
	.word w_DO_CUR
	.word w_KBD_gt_CL
	.word w_0BRANCH
	.word .loword(t_93BA - *)
	.word w_EXIT
n_ULON:
	.byte $84,"ULO",'N'|$80
	.word n_UL_KEY
w_ULON:
	.word DOCOL
	.word w_LIT
	.word $938D
	.word w_CFA
	.word w_lt_EMIT_gt
	.word w_store
	.word w_LIT
	.word $93A8
	.word w_CFA
	.word w_lt_CR_gt
	.word w_store
	.word w_LIT
	.word $93BA
	.word w_CFA
	.word w_lt_KEY_gt
	.word w_store
	.word w_LIT
	.word $93BA
	.word w_CFA
	.word w_lt_ESCKEY_gt
	.word w_store
	.word w_EXIT
n_ULOFF:
	.byte $85,"ULOF",'F'|$80
	.word n_ULON
w_ULOFF:
	.word DOCOL
	.word w_MION
	.word w_VON
	.word w_EXIT
