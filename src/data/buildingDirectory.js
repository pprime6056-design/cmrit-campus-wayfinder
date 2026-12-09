/**
 * Verified Interior Directory & Floor Context for CMRIT Campus Blocks.
 *
 * Currently confirmed by user:
 * - A Block (MBA & MCA PG)
 * - B Block (Basic Science & Humanities 1st–4th floor, Underground labs, Ground Admin/Principal)
 * - Circular Bridge (2nd–4th floors, entered ONLY through B Block: Library on 2F, Dwani Auditorium on 3F–4F)
 * - D Block (Ground: Incubation Centre & Maker Space; 1st Floor: Seminar Hall, DSA, JAVA, EDA Labs)
 * - E Block (Student Hostel)
 *
 * C Block and D Block upper-floor details will be added once confirmed.
 */

export const BUILDING_DIRECTORY = {
  'a-block': {
    department: 'MBA & MCA Postgraduate (PG)',
    note: 'Houses MBA and MCA postgraduate departments.',
    floors: [
      {
        code: 'PG',
        title: 'MBA & MCA Departments',
        items: [
          {
            name: 'MBA Department',
            side: 'A Block',
            detail: 'Master of Business Administration (Postgraduate)',
          },
          {
            name: 'MCA Department',
            side: 'A Block',
            detail: 'Master of Computer Applications (Postgraduate)',
          },
        ],
      },
    ],
  },

  'b-block': {
    department: 'Basic Science & Humanities (1st Year) · Administration',
    note: '1st–4th floors house Basic Science & Humanities (1st year). The 2nd–4th floor circular bridge (Library & Dwani Auditorium) is accessed exclusively through B Block.',
    floors: [
      {
        code: 'UG',
        title: 'Underground Floor (Labs)',
        items: [
          { name: 'CAED Lab', side: 'Underground Floor', detail: 'Computer-Aided Engineering Drawing Lab' },
          { name: 'C Programming Lab', side: 'Underground Floor', detail: '1st Year Computing Lab' },
          { name: 'Math Lab', side: 'Underground Floor', detail: 'Mathematics Lab' },
        ],
      },
      {
        code: 'G',
        title: 'Ground Floor (Administration)',
        items: [
          { name: 'Principal Office', side: 'Ground Floor', detail: 'Main administrative wing' },
          { name: 'Reception Cell', side: 'Ground Floor', detail: 'Visitor & student inquiry reception' },
          { name: 'Administrative Offices', side: 'Ground Floor', detail: 'Campus administration counters' },
        ],
      },
      {
        code: '1F',
        title: '1st Floor',
        items: [
          { name: '1st Year Classrooms', side: '1st Floor', detail: 'Basic Science & Humanities lecture rooms' },
        ],
      },
      {
        code: '2F',
        title: '2nd Floor (Bridge Connection)',
        items: [
          {
            name: 'Library',
            side: 'Left at entry (Circular Bridge)',
            detail: 'Accessed via B Block 2nd floor left wing onto the circular bridge.',
          },
          {
            name: 'Chemistry & Physics Labs',
            side: 'Right at entry',
            detail: '1st Year Chemistry and Physics laboratories inside B Block.',
          },
        ],
      },
      {
        code: '3F',
        title: '3rd Floor (Bridge Connection)',
        items: [
          {
            name: 'Dwani Auditorium (Main Entry)',
            side: 'Left at entry (Circular Bridge)',
            detail: 'Main auditorium entrance via B Block 3rd floor left wing.',
          },
          {
            name: '1st Year Classrooms',
            side: 'Right at entry',
            detail: 'Basic Science & Humanities classrooms.',
          },
        ],
      },
      {
        code: '4F',
        title: '4th Floor (Bridge Connection)',
        items: [
          {
            name: 'Basic Science & Humanities Staff Room',
            side: 'Left at entry',
            detail: 'Faculty room for Basic Science & Humanities.',
          },
          {
            name: 'Dwani Auditorium (Entry 2)',
            side: 'Right at entry (Circular Bridge)',
            detail: 'Upper auditorium entrance via B Block 4th floor right wing.',
          },
        ],
      },
    ],
  },

  'd-block': {
    department: 'Incubation Centre · Maker Space · Computing Labs',
    note: 'Ground and 1st floor facilities verified; upper floor details are pending confirmation.',
    floors: [
      {
        code: 'G',
        title: 'Ground Floor (Innovation & Prototyping)',
        items: [
          {
            name: 'Incubation Centre',
            side: 'Ground Floor',
            detail: 'Startup and student entrepreneurship incubation centre',
          },
          {
            name: 'Maker Space',
            side: 'Ground Floor',
            detail: 'Prototyping, hardware tinkering, and project workspace',
          },
        ],
      },
      {
        code: '1F',
        title: '1st Floor (Seminar Hall & Labs)',
        items: [
          {
            name: 'Seminar Hall',
            side: '1st Floor',
            detail: 'Department seminars, talks, and workshops',
          },
          {
            name: 'DSA Lab',
            side: '1st Floor',
            detail: 'Data Structures and Algorithms laboratory',
          },
          {
            name: 'JAVA Lab',
            side: '1st Floor',
            detail: 'Java programming laboratory',
          },
          {
            name: 'EDA Lab',
            side: '1st Floor',
            detail: 'Electronic Design Automation laboratory',
          },
        ],
      },
    ],
  },

  'e-block': {
    department: 'Student Hostel',
    note: 'E Block serves as the campus student hostel at the northwest corner.',
    floors: [
      {
        code: 'Hostel',
        title: 'Residential Hostel Block',
        items: [
          {
            name: 'Student Hostel',
            side: 'E Block',
            detail: 'On-campus student hostel residence (northwest wing)',
          },
        ],
      },
    ],
  },
}

/**
 * Searchable sub-locations (offices, labs, departments, and circular-bridge venues)
 * mapped directly to their ground-level campus block entry for walking navigation.
 */
export const OFFICE_SEARCH_ITEMS = [
  {
    id: 'office-mba',
    name: 'MBA Department (PG)',
    blockId: 'a-block',
    blockName: 'A Block',
    floorCode: 'PG',
    guidance: 'Located in A Block (Postgraduate MBA & MCA).',
    keywords: ['mba', 'management', 'pg', 'postgraduate', 'business'],
  },
  {
    id: 'office-mca',
    name: 'MCA Department (PG)',
    blockId: 'a-block',
    blockName: 'A Block',
    floorCode: 'PG',
    guidance: 'Located in A Block (Postgraduate MBA & MCA).',
    keywords: ['mca', 'computer applications', 'pg', 'postgraduate'],
  },
  {
    id: 'office-principal',
    name: 'Principal Office',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: 'G',
    guidance: 'B Block · Ground Floor (Administrative wing).',
    keywords: ['principal', 'office', 'head', 'admin'],
  },
  {
    id: 'office-reception',
    name: 'Reception Cell',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: 'G',
    guidance: 'B Block · Ground Floor (Reception & inquiry cell).',
    keywords: ['reception', 'front desk', 'helpdesk', 'inquiry', 'office'],
  },
  {
    id: 'office-admin',
    name: 'Administrative Offices',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: 'G',
    guidance: 'B Block · Ground Floor (Administrative offices).',
    keywords: ['admin', 'administration', 'office', 'accounts', 'admission'],
  },
  {
    id: 'office-library',
    name: 'Library',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: '2F',
    guidance: 'Enter B Block → 2nd Floor → Left side at entry (Circular Bridge).',
    keywords: ['library', 'books', 'reading', 'study', 'circular bridge'],
  },
  {
    id: 'office-dwani',
    name: 'Dwani Auditorium',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: '3F',
    guidance: 'Enter B Block → 3rd Floor Left (Main Entry) or 4th Floor Right (Entry 2).',
    keywords: ['dwani', 'dhwani', 'auditorium', 'hall', 'stage', 'events', 'circular bridge'],
  },
  {
    id: 'office-bsh',
    name: 'Basic Science & Humanities Dept (1st Year)',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: '4F',
    guidance: 'B Block · 1st–4th Floors (Staff Room on 4th Floor Left; Classrooms on 1F & 3F Right).',
    keywords: ['basic science', 'humanities', 'bsh', 'first year', '1st year', 'staff room', 'faculty'],
  },
  {
    id: 'office-chem-phys',
    name: 'Chemistry & Physics Labs',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: '2F',
    guidance: 'Enter B Block → 2nd Floor → Right side at entry.',
    keywords: ['chemistry', 'physics', 'lab', 'science', '1st year'],
  },
  {
    id: 'office-caed',
    name: 'CAED Lab',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: 'UG',
    guidance: 'B Block · Underground Floor.',
    keywords: ['caed', 'drawing', 'cad', 'lab', 'underground', 'basement'],
  },
  {
    id: 'office-c-prog',
    name: 'C Programming Lab',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: 'UG',
    guidance: 'B Block · Underground Floor.',
    keywords: ['c programming', 'coding', 'computer lab', 'lab', 'underground', 'basement'],
  },
  {
    id: 'office-math-lab',
    name: 'Math Lab',
    blockId: 'b-block',
    blockName: 'B Block',
    floorCode: 'UG',
    guidance: 'B Block · Underground Floor.',
    keywords: ['math', 'mathematics', 'lab', 'underground', 'basement'],
  },
  {
    id: 'office-incubation',
    name: 'Incubation Centre',
    blockId: 'd-block',
    blockName: 'D Block',
    floorCode: 'G',
    guidance: 'D Block · Ground Floor.',
    keywords: ['incubation', 'incubation centre', 'incubation center', 'startup', 'entrepreneurship', 'innovation'],
  },
  {
    id: 'office-maker-space',
    name: 'Maker Space',
    blockId: 'd-block',
    blockName: 'D Block',
    floorCode: 'G',
    guidance: 'D Block · Ground Floor.',
    keywords: ['maker space', 'makerspace', 'prototyping', 'hardware', 'innovation', 'tinkering', 'lab'],
  },
  {
    id: 'office-d-seminar',
    name: 'Seminar Hall (D Block)',
    blockId: 'd-block',
    blockName: 'D Block',
    floorCode: '1F',
    guidance: 'D Block · 1st Floor.',
    keywords: ['seminar hall', 'seminar', 'hall', 'presentation', 'd block', 'talk'],
  },
  {
    id: 'office-dsa-lab',
    name: 'DSA Lab',
    blockId: 'd-block',
    blockName: 'D Block',
    floorCode: '1F',
    guidance: 'D Block · 1st Floor.',
    keywords: ['dsa', 'data structures', 'algorithms', 'lab', 'computer lab', 'coding'],
  },
  {
    id: 'office-java-lab',
    name: 'JAVA Lab',
    blockId: 'd-block',
    blockName: 'D Block',
    floorCode: '1F',
    guidance: 'D Block · 1st Floor.',
    keywords: ['java', 'oop', 'lab', 'computer lab', 'coding'],
  },
  {
    id: 'office-eda-lab',
    name: 'EDA Lab',
    blockId: 'd-block',
    blockName: 'D Block',
    floorCode: '1F',
    guidance: 'D Block · 1st Floor.',
    keywords: ['eda', 'electronic design automation', 'vlsi', 'electronics', 'lab'],
  },
  {
    id: 'office-hostel',
    name: 'Hostel (E Block)',
    blockId: 'e-block',
    blockName: 'E Block (Hostel)',
    floorCode: 'Hostel',
    guidance: 'Located in E Block (campus student hostel).',
    keywords: ['hostel', 'dorm', 'dormitory', 'residence', 'accommodation', 'stay', 'e block'],
  },
]

export function searchOffices(query) {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  return OFFICE_SEARCH_ITEMS.filter((item) => {
    const hay = `${item.name} ${item.blockName} ${item.floorCode} ${item.guidance} ${item.keywords.join(' ')}`.toLowerCase()
    return hay.includes(needle)
  })
}

export function toOfficeSelectionId(officeId) {
  return `office:${officeId}`
}

export function getSelectedOffice(selectionId) {
  if (!selectionId || !selectionId.startsWith('office:')) return null
  const officeId = selectionId.slice(7)
  return OFFICE_SEARCH_ITEMS.find((item) => item.id === officeId) ?? null
}

export function resolveBlockId(selectionId) {
  if (!selectionId) return ''
  const office = getSelectedOffice(selectionId)
  return office ? office.blockId : selectionId
}
