import type { Register } from 'claude-code'

// Шаблон, который кнопка «Шаблон» кладёт в поле ввода.
const TEMPLATE = [
  'Цель: (что я хочу получить в конце?)',
  'Для кого: (кто будет пользоваться результатом?)',
  'Что сделать: (опиши задачу своими словами)',
  'Как должно выглядеть: (стиль, цвета, длина, формат)',
  'Чего НЕ делать: (что точно не нужно)',
].join('\n')

// Что получает Claude, когда нажата кнопка «Улучшить».
const improve = (draft: string) =>
  [
    'Ты — Промпт-мастер. Вот мой черновой запрос:',
    '',
    `«${draft}»`,
    '',
    'Помоги превратить его в понятный и хороший промпт. Пока НЕ выполняй сам запрос.',
    '1. Если не хватает важного, задай мне не больше 3 коротких простых вопросов и подожди ответа.',
    '2. Потом напиши готовый промпт в одном блоке, по пунктам: Цель, Контекст, Задача, Формат результата, Ограничения.',
    '3. Ниже одной-двумя фразами объясни, что ты улучшил.',
    'Пиши простым русским языком, как для 10-летнего.',
  ].join('\n')

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'prompt-master',
      description: 'Промпт-мастер: улучшить запрос (или вставить шаблон, если поле пустое)',
      argumentHint: '[твой запрос]',
      aliases: ['pm'],
    })

    return next(e)
  })

  on('command.run', { command: 'prompt-master' }, async ($, e) => {
    const draft = e.args.trim()
    if (draft === '') {
      await $.prompt.fill({ text: TEMPLATE })
      return { text: 'Промпт-мастер положил шаблон в поле ввода. Заполни скобки и нажми «Улучшить».' }
    }
    await $.prompt.submit({ text: improve(draft), asUser: true, consent: 'Typed /prompt-master' })
    return { text: 'Промпт-мастер взялся за твой запрос.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) {
      return next(e)
    }
    const { Box, Button, Text } = $.ui.resolve(e)

    const onTemplate = async () => {
      await $.prompt.fill({ text: TEMPLATE })
    }
    const onImprove = async () => {
      const { text } = await $.prompt.read()
      const draft = text.trim()
      if (draft === '') {
        $.ui.toast('Сначала напиши свой запрос в поле ввода, потом нажми «Улучшить».')
        return
      }
      await $.prompt.fill({ text: '' })
      await $.prompt.submit({ text: improve(draft), asUser: true, consent: 'Pressed Улучшить' })
    }

    return (
      <Box gap="sm" alignItems="center">
        <Text>✨ Промпт-мастер</Text>
        <Box flexGrow={1} />
        <Button key="template" label="Шаблон" onPress={onTemplate} />
        <Button key="improve" label="Улучшить" onPress={onImprove} />
      </Box>
    )
  })
}
