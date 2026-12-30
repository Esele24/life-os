alter table public.profiles
  alter column year_theme set default '',
  alter column word_for_year set default '',
  alter column personal_declaration set default '',
  alter column currency_code set default '';

alter table public.profiles
  drop constraint if exists profiles_year_theme_check,
  drop constraint if exists profiles_word_for_year_check,
  drop constraint if exists profiles_currency_code_check;

alter table public.profiles
  add constraint profiles_year_theme_check
    check (char_length(year_theme) <= 80),
  add constraint profiles_word_for_year_check
    check (char_length(word_for_year) <= 40),
  add constraint profiles_currency_code_check
    check (currency_code = '' or currency_code ~ '^[A-Z]{3}$');

update public.profiles
set
  year_theme = case
    when year_theme = 'THE YEAR OF BECOMING' then ''
    else year_theme
  end,
  word_for_year = case
    when word_for_year = 'BECOMING' then ''
    else word_for_year
  end,
  personal_declaration = case
    when personal_declaration =
      'I want to become a man who trusts himself, keeps his promises, is consistent, physically strong, spiritually grounded, intellectually developed, financially responsible and professionally competent. I want to treat my girlfriend well, lead effectively, develop meaningful relationships, create value and build something of my own. I want to grow in capacity across every area of my life.'
      then ''
    else personal_declaration
  end,
  currency_code = case
    when currency_code = 'NGN' then ''
    else currency_code
  end
where year_theme = 'THE YEAR OF BECOMING'
  or word_for_year = 'BECOMING'
  or personal_declaration =
    'I want to become a man who trusts himself, keeps his promises, is consistent, physically strong, spiritually grounded, intellectually developed, financially responsible and professionally competent. I want to treat my girlfriend well, lead effectively, develop meaningful relationships, create value and build something of my own. I want to grow in capacity across every area of my life.'
  or currency_code = 'NGN';
